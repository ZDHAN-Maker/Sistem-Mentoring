import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import api from "../../axiosInstance";
import { useAuth } from "../../context/useAuth";
import {
  Check,
  Circle,
  Copy,
  FileText,
  Hand,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Save,
  Send,
  Smile,
  StopCircle,
  Unlock,
  Users,
  Video,
  VideoOff,
  VolumeX,
  X,
} from "lucide-react";

// STUN saja tidak cukup untuk sebagian jaringan seluler/kantor. Isi VITE_TURN_* agar video
// tetap tersambung lewat server relay.
const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  ...(import.meta.env.VITE_TURN_URL
    ? [
        {
          urls: import.meta.env.VITE_TURN_URL.split(",").map((url) => url.trim()),
          username: import.meta.env.VITE_TURN_USERNAME,
          credential: import.meta.env.VITE_TURN_CREDENTIAL,
        },
      ]
    : []),
];

const REACTION_EMOJIS = ["👏", "👍", "🔥", "❤️", "🎉"];

// Peringatan sebelum sesi ditutup otomatis oleh batas durasi paket
const ENDING_SOON_SECONDS = 5 * 60;

function formatElapsed(sec) {
  const s = Math.max(0, Number(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function VideoTile({ stream, participant, isLocal, isScreenSharing }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (stream && el.srcObject !== stream) {
      el.srcObject = stream;
    } else if (!stream) {
      el.srcObject = null;
    }
  }, [stream]);

  const showVideo = Boolean(stream && (participant?.is_cam_on || isScreenSharing));
  const initial = (participant?.name || "U").charAt(0).toUpperCase();

  return (
    <div className="relative rounded-2xl overflow-hidden bg-[#141821] border border-white/10 shadow-xl flex items-center justify-center min-h-[200px] h-full w-full group">
      {/* Tetap terpasang saat kamera mati, karena elemen ini juga memutar suara peserta */}
      {stream && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={`w-full h-full ${showVideo ? "" : "hidden"} ${isScreenSharing ? "object-contain bg-black" : "object-cover"} ${
            isLocal && !isScreenSharing ? "scale-x-[-1]" : ""
          }`}
        />
      )}
      {!showVideo && (
        <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#F4B840] to-amber-600 text-[#12151D] font-display font-black text-2xl flex items-center justify-center shadow-lg">
            {initial}
          </div>
          <p className="text-xs text-slate-400 font-medium">Kamera dimatikan</p>
        </div>
      )}

      {/* Top-Left Badges */}
      <div className="absolute top-3 left-3 flex items-center gap-1.5">
        {participant?.role === "host" && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F4B840] text-[#12151D] shadow-sm">
            HOST
          </span>
        )}
        {isScreenSharing && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500 text-white shadow-sm">
            Berbagi Layar
          </span>
        )}
      </div>

      {/* Top-Right Raise Hand */}
      {participant?.is_hand_raised && (
        <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-amber-400 text-[#12151D] text-[11px] font-extrabold inline-flex items-center gap-1 shadow-md animate-bounce">
          <Hand size={12} />
          Angkat Tangan
        </div>
      )}

      {/* Bottom Name & Mic Pill */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/65 backdrop-blur-md border border-white/10 text-white text-xs font-semibold max-w-[80%]">
          {participant?.is_mic_on ? (
            <Mic size={13} className="text-emerald-400 shrink-0" />
          ) : (
            <MicOff size={13} className="text-rose-400 shrink-0" />
          )}
          <span className="truncate">
            {participant?.name || "Peserta"} {isLocal ? "(Anda)" : ""}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function LiveRoomStage({ roomCode, initialRoom, onExit }) {
  const { user } = useAuth();
  const [phase, setPhase] = useState("lobby"); // "lobby" | "joined"
  const [roomInfo, setRoomInfo] = useState(initialRoom || null);
  const [planLimits, setPlanLimits] = useState(null);
  const [isHost, setIsHost] = useState(false);

  // Media controls
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [mediaWarning, setMediaWarning] = useState("");
  const [localStream, setLocalStream] = useState(null);
  const [displayStream, setDisplayStream] = useState(null);

  // Live room state
  const [participants, setParticipants] = useState([]);
  const [remoteStreams, setRemoteStreams] = useState({}); // { userId: MediaStream }
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [sidePanel, setSidePanel] = useState(null); // null | "chat" | "participants" | "notes"
  const [notesInput, setNotesInput] = useState(initialRoom?.host_notes || "");
  const [savingNotes, setSavingNotes] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [statusNotice, setStatusNotice] = useState("");
  const remainingSec = roomInfo?.remaining_seconds ?? null;
  const isEndingSoon = phase === "joined" && remainingSec !== null && remainingSec <= ENDING_SOON_SECONDS;
  const [joining, setJoining] = useState(false);

  // Refs for WebRTC & cleanup
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const peersRef = useRef({}); // { peerUserId: RTCPeerConnection }
  const peerJoinedAtRef = useRef({}); // { peerUserId: joined_at saat koneksi dibuat }
  const pendingIceRef = useRef({}); // { peerUserId: kandidat ICE yang tiba sebelum offer/answer }
  const signalQueueRef = useRef(Promise.resolve());
  const lastMessageIdRef = useRef(0);
  const lastReactionIdRef = useRef(0);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const lobbyVideoRef = useRef(null);
  const chatEndRef = useRef(null);

  // Lock page scroll while Live Stage is open
  useEffect(() => {
    const prevHtml = document.documentElement.style.overflow;
    const prevBody = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
    };
  }, []);

  // Pasang mikrofon dan kamera (atau layar yang dibagikan) ke koneksi. Jalur yang belum punya perangkat
  // tetap dibuka dengan track kosong, sehingga bisa diisi nanti tanpa negosiasi ulang.
  const attachOutgoingTracks = useCallback((pc) => {
    const tracks = {
      audio: localStreamRef.current?.getAudioTracks()[0] || null,
      video: screenStreamRef.current?.getVideoTracks()[0] || localStreamRef.current?.getVideoTracks()[0] || null,
    };
    return Promise.all(
      pc.getTransceivers().map((transceiver) => {
        transceiver.direction = "sendrecv";
        return transceiver.sender.replaceTrack(tracks[transceiver.receiver.track.kind]).catch(() => {});
      })
    );
  }, []);

  const attachOutgoingTracksToAll = useCallback(() => {
    Object.values(peersRef.current).forEach(attachOutgoingTracks);
  }, [attachOutgoingTracks]);

  // Load room info & initialize preview camera in Lobby
  useEffect(() => {
    let active = true;
    const initLobby = async () => {
      try {
        const res = await api.get(`/live-rooms/${roomCode}`);
        if (!active) return;
        const data = res.data?.data;
        setRoomInfo(data);
        setPlanLimits(res.data?.plan_limits || null);
        setIsHost(Boolean(res.data?.is_host));
        setNotesInput(data?.host_notes || "");
      } catch (err) {
        if (active) {
          setStatusNotice(err.response?.data?.message || "Gagal memuat detail ruang Maccalos Live.");
        }
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaWarning("Browser tidak mendukung akses kamera/mikrofon langsung. Anda tetap dapat bergabung sebagai penonton.");
        setCamOn(false);
        setMicOn(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: true,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        setLocalStream(stream);
        attachOutgoingTracksToAll();
      } catch {
        // Fallback audio only
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (!active) {
            audioStream.getTracks().forEach((t) => t.stop());
            return;
          }
          localStreamRef.current = audioStream;
          setLocalStream(audioStream);
          attachOutgoingTracksToAll();
          setCamOn(false);
          setMediaWarning("Kamera tidak terdeteksi — Anda bergabung dengan audio saja.");
        } catch {
          setCamOn(false);
          setMicOn(false);
          setMediaWarning("Kamera & mikrofon tidak tersedia atau izin ditolak. Anda tetap bisa bergabung & melihat layar peserta lain.");
        }
      }
    };

    initLobby();

    return () => {
      active = false;
      Object.values(peersRef.current).forEach((pc) => {
        try {
          pc.close();
        } catch {
          // ignore
        }
      });
      peersRef.current = {};
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
      }
    };
  }, [roomCode, attachOutgoingTracksToAll]);

  useEffect(() => {
    if (lobbyVideoRef.current && localStream) {
      lobbyVideoRef.current.srcObject = localStream;
    }
  }, [localStream, phase, camOn]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sidePanel]);

  // Elapsed timer when joined
  useEffect(() => {
    if (phase !== "joined") return;
    const t = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  // Dikirim berurutan: kandidat ICE tidak boleh mendahului offer/answer miliknya
  const sendSignalToPeer = useCallback(
    (receiverId, type, payload) => {
      signalQueueRef.current = signalQueueRef.current.then(() =>
        api.post(`/live-rooms/${roomCode}/signal`, { receiver_id: receiverId, type, payload }).catch((err) => {
          console.warn("Sinyal live gagal dikirim:", type, err.message);
        })
      );
      return signalQueueRef.current;
    },
    [roomCode]
  );

  const closePeer = useCallback((peerUserId) => {
    peersRef.current[peerUserId]?.close();
    delete peersRef.current[peerUserId];
    delete peerJoinedAtRef.current[peerUserId];
    setRemoteStreams((prev) => {
      const copy = { ...prev };
      delete copy[peerUserId];
      return copy;
    });
  }, []);

  const createPeerConnection = useCallback(
    (peerUserId) => {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignalToPeer(peerUserId, "ice-candidate", { candidate: event.candidate.toJSON() });
        }
      };

      pc.ontrack = ({ track }) => {
        setRemoteStreams((prev) => ({
          ...prev,
          [peerUserId]: new MediaStream([...(prev[peerUserId]?.getTracks() || []), track]),
        }));
      };

      // Koneksi yang gagal dilepas; sinkronisasi berikutnya membuat koneksi baru
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" && peersRef.current[peerUserId] === pc) closePeer(peerUserId);
      };

      peersRef.current[peerUserId] = pc;
      return pc;
    },
    [sendSignalToPeer, closePeer]
  );

  const flushPendingIce = useCallback(async (peerId, pc) => {
    const candidates = pendingIceRef.current[peerId] || [];
    delete pendingIceRef.current[peerId];
    for (const candidate of candidates) {
      await pc.addIceCandidate(candidate).catch(() => {}); // kandidat milik koneksi lama
    }
  }, []);

  const handleIncomingSignal = useCallback(
    async (sig) => {
      const peerId = Number(sig.sender_id);
      if (!peerId || peerId === Number(user?.id)) return;

      try {
        if (sig.type === "offer") {
          // Offer baru berarti lawan bicara memulai ulang koneksinya
          if (peersRef.current[peerId]) closePeer(peerId);
          const pc = createPeerConnection(peerId);
          await pc.setRemoteDescription(sig.payload);
          await attachOutgoingTracks(pc);
          await pc.setLocalDescription(await pc.createAnswer());
          sendSignalToPeer(peerId, "answer", { type: "answer", sdp: pc.localDescription.sdp });
          await flushPendingIce(peerId, pc);
        } else if (sig.type === "answer") {
          const pc = peersRef.current[peerId];
          if (pc?.signalingState === "have-local-offer") {
            await pc.setRemoteDescription(sig.payload);
            await flushPendingIce(peerId, pc);
          }
        } else if (sig.type === "ice-candidate" && sig.payload?.candidate) {
          const pc = peersRef.current[peerId];
          if (pc?.remoteDescription) {
            await pc.addIceCandidate(sig.payload.candidate);
          } else {
            (pendingIceRef.current[peerId] ||= []).push(sig.payload.candidate);
          }
        }
      } catch (err) {
        console.warn("Sinyal live tidak bisa diproses:", sig.type, err.message);
      }
    },
    [createPeerConnection, closePeer, attachOutgoingTracks, flushPendingIce, sendSignalToPeer, user?.id]
  );

  const handleJoinRoom = async () => {
    setJoining(true);
    setStatusNotice("");
    try {
      const res = await api.post(`/live-rooms/${roomCode}/join`, {
        is_mic_on: micOn,
        is_cam_on: camOn,
      });
      const data = res.data?.data;
      setRoomInfo(data?.room || roomInfo);
      setParticipants(data?.participants || []);
      const initialMsgs = data?.messages || [];
      setMessages(initialMsgs);
      if (initialMsgs.length > 0) {
        lastMessageIdRef.current = initialMsgs[initialMsgs.length - 1].id;
      }
      setPlanLimits(data?.plan_limits || planLimits);
      setIsHost(Boolean(data?.is_host));
      setPhase("joined");
    } catch (err) {
      setStatusNotice(err.response?.data?.message || "Tidak dapat bergabung ke ruangan.");
    } finally {
      setJoining(false);
    }
  };

  // Sync polling loop when joined
  useEffect(() => {
    if (phase !== "joined") return;

    let cancelled = false;

    const runSync = async () => {
      if (cancelled) return;
      try {
        const res = await api.get(`/live-rooms/${roomCode}/sync`, {
          params: {
            last_message_id: lastMessageIdRef.current,
            last_reaction_id: lastReactionIdRef.current,
          },
        });
        if (cancelled) return;
        const data = res.data?.data;
        if (!data) return;

        // Room ended check
        if (data.room?.status === "ended") {
          cancelled = true;
          // Simpan rekaman yang masih berjalan sebelum ruangan ditutup
          if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
          setIsRecording(false);
          const byLimit = data.room.ended_by_limit;
          setRoomInfo((prev) => ({ ...(prev || {}), remaining_seconds: null }));
          setStatusNotice(
            byLimit
              ? `Sesi berakhir: batas ${data.room.duration_limit_minutes} menit telah habis.`
              : "Host telah mengakhiri sesi Maccalos Live ini."
          );
          setTimeout(() => onExit(), byLimit ? 4000 : 1800);
          return;
        }

        if (data.seat_lost) {
          cancelled = true;
          setStatusNotice("Koneksi Anda sempat terputus dan kursi sudah dipakai peserta lain.");
          setTimeout(() => onExit(), 4000);
          return;
        }

        setRoomInfo((prev) => ({ ...(prev || {}), ...(data.room || {}) }));

        // Host forced mute check
        if (data.mute_requested_at) {
          if (localStreamRef.current) {
            localStreamRef.current.getAudioTracks().forEach((t) => {
              t.enabled = false;
            });
          }
          setMicOn(false);
          setStatusNotice("Host telah membisukan mikrofon Anda.");
          setTimeout(() => setStatusNotice(""), 4000);
        }

        const activeList = data.participants || [];
        setParticipants(activeList);

        // Initiate WebRTC offer deterministically (lower user_id initiates)
        const activeIds = new Set(activeList.map((p) => Number(p.user_id)));
        for (const peer of activeList) {
          const peerId = Number(peer.user_id);
          if (peerId === Number(user?.id)) continue;
          if (Number(user?.id) > peerId) continue;
          // joined_at berubah = peserta memuat ulang halaman, koneksi lamanya sudah mati
          if (peersRef.current[peerId] && peerJoinedAtRef.current[peerId] !== peer.joined_at) closePeer(peerId);
          if (peersRef.current[peerId]) continue;

          const pc = createPeerConnection(peerId);
          peerJoinedAtRef.current[peerId] = peer.joined_at;
          try {
            pc.addTransceiver("audio");
            pc.addTransceiver("video");
            await attachOutgoingTracks(pc);
            await pc.setLocalDescription(await pc.createOffer());
            sendSignalToPeer(peerId, "offer", { type: "offer", sdp: pc.localDescription.sdp });
          } catch (err) {
            console.warn("Koneksi live gagal dimulai:", err.message);
          }
        }

        // Cleanup peers who left
        Object.keys(peersRef.current).forEach((pid) => {
          if (!activeIds.has(Number(pid))) closePeer(pid);
        });

        // Process incoming WebRTC signals
        for (const sig of data.signals || []) {
          await handleIncomingSignal(sig);
        }

        // Process new messages
        const newMsgs = data.messages || [];
        if (newMsgs.length > 0) {
          lastMessageIdRef.current = newMsgs[newMsgs.length - 1].id;
          setMessages((prev) => {
            const existing = new Set(prev.map((m) => m.id));
            return [...prev, ...newMsgs.filter((m) => !existing.has(m.id))];
          });
        }

        // Process floating reactions
        const newReacts = data.reactions || [];
        if (newReacts.length > 0) {
          lastReactionIdRef.current = newReacts[newReacts.length - 1].id;
          setFloatingReactions((prev) => [...prev, ...newReacts]);
          setTimeout(() => {
            const dropIds = new Set(newReacts.map((r) => r.id));
            setFloatingReactions((prev) => prev.filter((r) => !dropIds.has(r.id)));
          }, 3500);
        }
      } catch {
        // ignore transient poll errors
      }
    };

    runSync();
    const interval = setInterval(runSync, 1400);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [phase, roomCode, user?.id, createPeerConnection, closePeer, attachOutgoingTracks, sendSignalToPeer, handleIncomingSignal, onExit]);

  const syncStateToServer = async (patch) => {
    if (phase !== "joined") return;
    try {
      await api.post(`/live-rooms/${roomCode}/state`, patch);
    } catch {
      // ignore
    }
  };

  const handleToggleMic = () => {
    const next = !micOn;
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = next;
      });
    }
    setMicOn(next);
    syncStateToServer({ is_mic_on: next });
  };

  const handleToggleCam = () => {
    const next = !camOn;
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = next;
      });
    }
    setCamOn(next);
    syncStateToServer({ is_cam_on: next });
  };

  const handleToggleScreenShare = async () => {
    if (screenSharing) {
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
      }
      setDisplayStream(null);
      setScreenSharing(false);
      attachOutgoingTracksToAll();
      syncStateToServer({ is_screen_sharing: false });
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setStatusNotice("Browser ini tidak mendukung fitur Share Screen.");
      return;
    }

    try {
      const scrStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const screenTrack = scrStream.getVideoTracks()[0];
      screenStreamRef.current = scrStream;
      setDisplayStream(scrStream);
      setScreenSharing(true);
      attachOutgoingTracksToAll();
      syncStateToServer({ is_screen_sharing: true });

      screenTrack.onended = () => {
        screenStreamRef.current = null;
        setDisplayStream(null);
        setScreenSharing(false);
        attachOutgoingTracksToAll();
        syncStateToServer({ is_screen_sharing: false });
      };
    } catch {
      // user cancelled share screen picker
    }
  };

  const handleToggleHand = () => {
    const next = !handRaised;
    setHandRaised(next);
    syncStateToServer({ is_hand_raised: next });
  };

  const handleSendReaction = async (emoji) => {
    setShowReactionPicker(false);
    await sendSignalToPeer(null, "reaction", { emoji });
  };

  const handleToggleRecording = () => {
    if (planLimits && !planLimits.allow_recording) {
      setStatusNotice("Fitur Rekam Sesi tersedia pada paket Pro & Studio.");
      setTimeout(() => setStatusNotice(""), 4000);
      return;
    }

    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const targetStream = screenStreamRef.current || localStreamRef.current;
    if (!targetStream) {
      setStatusNotice("Aktifkan kamera/mikrofon atau Share Screen terlebih dahulu untuk merekam.");
      return;
    }

    try {
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(targetStream, { mimeType: "video/webm" });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `maccalos-live-${roomCode.toLowerCase()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch {
      setStatusNotice("Browser tidak mendukung perekaman video WebM.");
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput("");
    try {
      const res = await api.post(`/live-rooms/${roomCode}/messages`, { message: text });
      const created = res.data?.data;
      if (created) {
        lastMessageIdRef.current = Math.max(lastMessageIdRef.current, created.id);
        setMessages((prev) => [...prev, created]);
      }
    } catch {
      // ignore
    }
  };

  const handleHostAction = async (action, extra = {}) => {
    try {
      if (action === "save_notes") setSavingNotes(true);
      const res = await api.post(`/live-rooms/${roomCode}/host-action`, {
        action,
        ...extra,
      });
      if (action === "toggle_lock") {
        setRoomInfo((prev) => ({ ...(prev || {}), is_locked: res.data?.data?.is_locked }));
      }
      if (action === "end_room") {
        onExit();
        return;
      }
      setStatusNotice(res.data?.message || "Aksi Host berhasil dijalankan.");
      setTimeout(() => setStatusNotice(""), 3000);
    } catch (err) {
      setStatusNotice(err.response?.data?.message || "Gagal menjalankan aksi Host.");
    } finally {
      if (action === "save_notes") setSavingNotes(false);
    }
  };

  const handleLeave = async () => {
    try {
      if (phase === "joined") {
        await api.post(`/live-rooms/${roomCode}/leave`);
      }
    } catch {
      // ignore
    }
    onExit();
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  // Build participant tiles list
  const myParticipantObj = {
    user_id: user?.id,
    name: user?.name || "Anda",
    role: isHost ? "host" : "participant",
    is_mic_on: micOn,
    is_cam_on: camOn,
    is_screen_sharing: screenSharing,
    is_hand_raised: handRaised,
  };
  const remoteParticipants = participants.filter((p) => Number(p.user_id) !== Number(user?.id));
  const totalTiles = 1 + remoteParticipants.length;

  const gridColsClass =
    totalTiles === 1
      ? "grid-cols-1 max-w-4xl mx-auto"
      : totalTiles === 2
      ? "grid-cols-1 md:grid-cols-2"
      : totalTiles <= 4
      ? "grid-cols-1 sm:grid-cols-2"
      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  const content = (
    <div className="fixed inset-0 z-[130] bg-[#0B0E14] text-white flex flex-col h-dvh w-screen overflow-hidden select-none">
      {/* Top Bar */}
      <header className="h-14 px-4 sm:px-6 border-b border-white/10 bg-[#12151D] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#F4B840] text-[#12151D] font-black text-sm flex items-center justify-center shrink-0">
            M
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display font-extrabold text-sm text-white truncate">
                {roomInfo?.title || "Maccalos Live"}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                LIVE
              </span>
              {roomInfo?.is_locked && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-[#F4B840] border border-[#F4B840]/30">
                  <Lock size={10} /> Terkunci
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 hover:text-[#F4B840] transition cursor-pointer font-mono"
              >
                <span>{roomCode}</span>
                {copiedCode ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
              </button>
              {phase === "joined" && (
                <>
                  <span>&bull;</span>
                  <span className="font-mono text-slate-300">{formatElapsed(elapsedSec)}</span>
                  {remainingSec !== null && (
                    <span className="text-amber-300 whitespace-nowrap">
                      (sisa {Math.ceil(remainingSec / 60)} mnt)
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isRecording && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-600/25 border border-rose-500/40 text-rose-300 text-[11px] font-bold">
              <Circle size={9} className="fill-rose-500 text-rose-500 animate-pulse" />
              Merekam
            </span>
          )}
          <button
            type="button"
            onClick={handleLeave}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
            title="Tutup Maccalos Live"
          >
            <X size={17} />
          </button>
        </div>
      </header>

      {isEndingSoon && (
        <div className="px-4 py-2 bg-amber-400 text-[#12151D] text-xs font-bold text-center shrink-0" role="status">
          Sesi berakhir otomatis dalam{" "}
          <span className="font-mono tabular-nums">{formatElapsed(remainingSec)}</span>
          {isHost && ". Simpan notulensi Anda sekarang."}
        </div>
      )}

      {/* Status Notice Toast */}
      {statusNotice && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#191C23] border border-[#F4B840]/40 text-xs font-semibold text-[#F4B840] shadow-2xl">
          {statusNotice}
        </div>
      )}

      {/* ================================================================= */}
      {/* PHASE 1: PRE-JOIN LOBBY                                           */}
      {/* ================================================================= */}
      {phase === "lobby" ? (
        <div className="flex-1 flex items-center justify-center p-4 sm:p-8 overflow-y-auto">
          <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Camera Preview */}
            <div className="lg:col-span-7 space-y-3">
              <div className="aspect-video rounded-3xl overflow-hidden bg-[#141821] border border-white/10 relative flex items-center justify-center shadow-2xl">
                {localStream && camOn ? (
                  <video
                    ref={lobbyVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#F4B840] to-amber-600 text-[#12151D] font-display font-black text-2xl flex items-center justify-center">
                      {(user?.name || "U").charAt(0).toUpperCase()}
                    </div>
                    <p className="text-xs text-slate-400">Kamera tidak aktif</p>
                  </div>
                )}

                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    className={`w-11 h-11 rounded-full flex items-center justify-center transition cursor-pointer ${
                      micOn
                        ? "bg-white/15 hover:bg-white/25 text-white backdrop-blur-md"
                        : "bg-rose-600 hover:bg-rose-700 text-white"
                    }`}
                  >
                    {micOn ? <Mic size={18} /> : <MicOff size={18} />}
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleCam}
                    className={`w-11 h-11 rounded-full flex items-center justify-center transition cursor-pointer ${
                      camOn
                        ? "bg-white/15 hover:bg-white/25 text-white backdrop-blur-md"
                        : "bg-rose-600 hover:bg-rose-700 text-white"
                    }`}
                  >
                    {camOn ? <Video size={18} /> : <VideoOff size={18} />}
                  </button>
                </div>
              </div>
              {mediaWarning && (
                <p className="text-xs text-amber-300/90 text-center">{mediaWarning}</p>
              )}
            </div>

            {/* Join Info Panel */}
            <div className="lg:col-span-5 bg-[#141821] border border-white/10 rounded-3xl p-6 space-y-5 shadow-2xl">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#F4B840]">
                  Siap Bergabung?
                </span>
                <h2 className="font-display font-extrabold text-xl text-white mt-1">
                  {roomInfo?.title || "Maccalos Live Room"}
                </h2>
                {roomInfo?.description && (
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    {roomInfo.description}
                  </p>
                )}
              </div>

              <div className="space-y-2 text-xs text-slate-300 bg-white/[0.03] border border-white/10 rounded-2xl p-4">
                <div className="flex justify-between">
                  <span className="text-slate-400">Kode Ruang</span>
                  <span className="font-mono font-bold text-[#F4B840]">{roomCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Host / Mentor</span>
                  <span className="font-semibold text-white">{roomInfo?.host_name || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Peserta Aktif</span>
                  <span className="font-semibold text-white">
                    {roomInfo?.active_participants ?? 0} / {roomInfo?.max_participants ?? 6}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={joining}
                  onClick={handleJoinRoom}
                  className="w-full py-3 rounded-2xl bg-[#F4B840] hover:bg-amber-400 text-[#12151D] font-extrabold text-sm transition cursor-pointer disabled:opacity-50"
                >
                  {joining ? "Menghubungkan..." : "Gabung ke Maccalos Live"}
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="w-full py-2.5 rounded-2xl bg-white/5 hover:bg-white/10 text-slate-300 font-semibold text-xs transition cursor-pointer"
                >
                  Kembali ke Daftar Ruang
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ================================================================= */
        /* PHASE 2: ACTIVE LIVE MEETING STAGE                                */
        /* ================================================================= */
        <>
          <div className="flex-1 flex min-h-0 relative overflow-hidden">
            {/* Floating Emoji Reactions */}
            {floatingReactions.length > 0 && (
              <div className="pointer-events-none absolute bottom-6 left-6 z-40 flex flex-col gap-2">
                {floatingReactions.map((r) => (
                  <div
                    key={r.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/70 border border-white/15 text-xs font-bold shadow-lg animate-bounce"
                  >
                    <span className="text-lg">{r.emoji}</span>
                    <span className="text-slate-200">{r.sender_name}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Video Grid Stage */}
            <div className="flex-1 p-3 sm:p-5 overflow-y-auto flex items-center justify-center">
              <div className={`grid gap-3 sm:gap-4 w-full h-full ${gridColsClass}`}>
                <VideoTile
                  stream={displayStream || localStream}
                  participant={myParticipantObj}
                  isLocal={true}
                  isScreenSharing={screenSharing}
                />

                {remoteParticipants.map((p) => (
                  <VideoTile
                    key={p.user_id}
                    stream={remoteStreams[p.user_id] || null}
                    participant={p}
                    isLocal={false}
                    isScreenSharing={p.is_screen_sharing}
                  />
                ))}
              </div>
            </div>

            {/* Collapsible Right Side Panel */}
            {sidePanel && (
              <aside className="w-80 sm:w-96 bg-[#12151D] border-l border-white/10 flex flex-col shrink-0">
                <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-white">
                    {sidePanel === "chat"
                      ? "Obrolan Ruang Rapat"
                      : sidePanel === "participants"
                      ? `Peserta Aktif (${totalTiles})`
                      : "Notulensi Sesi Mentor"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSidePanel(null)}
                    className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Chat Tab */}
                {sidePanel === "chat" && (
                  <>
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 maccalos-scroll-dark">
                      {messages.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-8">
                          Belum ada pesan. Mulai diskusi di sini!
                        </p>
                      ) : (
                        messages.map((m) => {
                          const mine = Number(m.user_id) === Number(user?.id);
                          return (
                            <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                              <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                                {mine ? "Anda" : m.user_name}
                              </span>
                              <div
                                className={`px-3 py-2 rounded-2xl text-xs max-w-[85%] break-words ${
                                  mine
                                    ? "bg-[#F4B840] text-[#12151D] font-semibold"
                                    : "bg-white/10 text-slate-100"
                                }`}
                              >
                                {m.message}
                              </div>
                            </div>
                          );
                        })
                      )}
                      <div ref={chatEndRef} />
                    </div>
                    <form onSubmit={handleSendChat} className="p-3 border-t border-white/10 flex gap-2">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Ketik pesan ke semua peserta..."
                        className="flex-1 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F4B840]"
                      />
                      <button
                        type="submit"
                        className="px-3 py-2 rounded-xl bg-[#F4B840] hover:bg-amber-400 text-[#12151D] cursor-pointer"
                      >
                        <Send size={14} />
                      </button>
                    </form>
                  </>
                )}

                {/* Participants Tab */}
                {sidePanel === "participants" && (
                  <div className="flex-1 overflow-y-auto p-3 space-y-2 maccalos-scroll-dark">
                    {[myParticipantObj, ...remoteParticipants].map((p) => {
                      const isMe = Number(p.user_id) === Number(user?.id);
                      return (
                        <div
                          key={p.user_id}
                          className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              {p.name} {isMe ? "(Anda)" : ""}
                            </p>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold">
                              {p.role === "host" ? "Host / Mentor" : "Peserta"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {p.is_hand_raised && <Hand size={13} className="text-[#F4B840]" />}
                            {p.is_mic_on ? (
                              <Mic size={13} className="text-emerald-400" />
                            ) : (
                              <MicOff size={13} className="text-rose-400" />
                            )}
                            {isHost && !isMe && p.is_mic_on && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleHostAction("mute_participant", { target_user_id: p.user_id })
                                }
                                title="Bisukan Peserta"
                                className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <VolumeX size={11} /> Mute
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Host Notes Tab */}
                {sidePanel === "notes" && (
                  <div className="flex-1 p-4 flex flex-col gap-3">
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Catat poin evaluasi dan tindak lanjut sesi bimbingan. Notulensi tersimpan di riwayat Maccalos Live.
                    </p>
                    <textarea
                      value={notesInput}
                      onChange={(e) => setNotesInput(e.target.value)}
                      readOnly={!isHost}
                      placeholder={
                        isHost
                          ? "Tuliskan ringkasan sesi, feedback, dan target pertemuan berikutnya..."
                          : "Menunggu catatan notulensi dari Mentor..."
                      }
                      className="flex-1 w-full p-3 rounded-2xl bg-white/5 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F4B840] resize-none"
                    />
                    {isHost && (
                      <button
                        type="button"
                        disabled={savingNotes}
                        onClick={() => handleHostAction("save_notes", { host_notes: notesInput })}
                        className="w-full py-2.5 rounded-xl bg-[#F4B840] hover:bg-amber-400 text-[#12151D] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Save size={14} />
                        {savingNotes ? "Menyimpan..." : "Simpan Notulensi Sesi"}
                      </button>
                    )}
                  </div>
                )}
              </aside>
            )}
          </div>

          {/* Bottom Control Dock */}
          <footer className="h-20 px-4 border-t border-white/10 bg-[#12151D] flex items-center justify-center gap-2 sm:gap-3 shrink-0 relative">
            {/* Reaction Picker Popover */}
            {showReactionPicker && (
              <div className="absolute bottom-22 left-1/2 -translate-x-1/2 px-3 py-2 rounded-2xl bg-[#1B202C] border border-white/15 shadow-2xl flex items-center gap-2 z-50">
                {REACTION_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => handleSendReaction(em)}
                    className="text-xl hover:scale-125 transition p-1 cursor-pointer"
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleToggleMic}
              title={micOn ? "Matikan Mikrofon" : "Nyalakan Mikrofon"}
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition cursor-pointer ${
                micOn ? "bg-white/10 hover:bg-white/20 text-white" : "bg-rose-600 hover:bg-rose-700 text-white"
              }`}
            >
              {micOn ? <Mic size={18} /> : <MicOff size={18} />}
            </button>

            <button
              type="button"
              onClick={handleToggleCam}
              title={camOn ? "Matikan Kamera" : "Nyalakan Kamera"}
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition cursor-pointer ${
                camOn ? "bg-white/10 hover:bg-white/20 text-white" : "bg-rose-600 hover:bg-rose-700 text-white"
              }`}
            >
              {camOn ? <Video size={18} /> : <VideoOff size={18} />}
            </button>

            <button
              type="button"
              onClick={handleToggleScreenShare}
              title={screenSharing ? "Hentikan Share Screen" : "Bagikan Layar"}
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition cursor-pointer ${
                screenSharing
                  ? "bg-indigo-500 text-white"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <MonitorUp size={18} />
            </button>

            <button
              type="button"
              onClick={handleToggleHand}
              title="Angkat Tangan"
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition cursor-pointer ${
                handRaised
                  ? "bg-[#F4B840] text-[#12151D]"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Hand size={18} />
            </button>

            <button
              type="button"
              onClick={() => setShowReactionPicker((v) => !v)}
              title="Kirim Reaksi"
              className="w-11 h-11 rounded-2xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
            >
              <Smile size={18} />
            </button>

            <button
              type="button"
              onClick={handleToggleRecording}
              title={isRecording ? "Hentikan & Unduh Rekaman" : "Rekam Sesi (.webm)"}
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition cursor-pointer ${
                isRecording
                  ? "bg-rose-600 text-white animate-pulse"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              {isRecording ? <StopCircle size={18} /> : <Circle size={18} />}
            </button>

            <div className="w-px h-7 bg-white/10 mx-1 hidden sm:block" />

            <button
              type="button"
              onClick={() => setSidePanel((p) => (p === "chat" ? null : "chat"))}
              title="Obrolan"
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition cursor-pointer ${
                sidePanel === "chat"
                  ? "bg-[#F4B840] text-[#12151D]"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <MessageSquare size={18} />
            </button>

            <button
              type="button"
              onClick={() => setSidePanel((p) => (p === "participants" ? null : "participants"))}
              title="Daftar Peserta"
              className={`relative w-11 h-11 rounded-2xl flex items-center justify-center transition cursor-pointer ${
                sidePanel === "participants"
                  ? "bg-[#F4B840] text-[#12151D]"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Users size={18} />
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F4B840] text-[#12151D] text-[10px] font-black flex items-center justify-center">
                {totalTiles}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSidePanel((p) => (p === "notes" ? null : "notes"))}
              title="Notulensi Sesi"
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition cursor-pointer ${
                sidePanel === "notes"
                  ? "bg-[#F4B840] text-[#12151D]"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <FileText size={18} />
            </button>

            {isHost && (
              <button
                type="button"
                onClick={() => handleHostAction("toggle_lock")}
                title={roomInfo?.is_locked ? "Buka Kunci Ruang" : "Kunci Ruang"}
                className={`w-11 h-11 rounded-2xl flex items-center justify-center transition cursor-pointer ${
                  roomInfo?.is_locked
                    ? "bg-amber-500/25 text-[#F4B840] border border-[#F4B840]/40"
                    : "bg-white/10 hover:bg-white/20 text-white"
                }`}
              >
                {roomInfo?.is_locked ? <Lock size={17} /> : <Unlock size={17} />}
              </button>
            )}

            <div className="w-px h-7 bg-white/10 mx-1" />

            {isHost ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Akhiri sesi Maccalos Live untuk seluruh peserta?")) {
                    handleHostAction("end_room");
                  }
                }}
                className="px-4 h-11 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-2 transition cursor-pointer"
              >
                <PhoneOff size={16} />
                <span className="hidden sm:inline">Akhiri Sesi</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLeave}
                className="px-4 h-11 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-2 transition cursor-pointer"
              >
                <PhoneOff size={16} />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            )}
          </footer>
        </>
      )}
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(content, document.body);
}

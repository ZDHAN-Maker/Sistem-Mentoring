import api from "../axiosInstance";

export const BADGE_SYNC_EVENT = "maccalos:badge-sync";

export function emitBadgeSync(partialOrFullBadges) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(BADGE_SYNC_EVENT, { detail: partialOrFullBadges || {} })
  );
}

export async function refreshBadgesFromServer() {
  try {
    const res = await api.get("/notifications/badges");
    const badges = res.data?.data;
    if (badges) {
      emitBadgeSync(badges);
    }
    return badges || null;
  } catch {
    return null;
  }
}

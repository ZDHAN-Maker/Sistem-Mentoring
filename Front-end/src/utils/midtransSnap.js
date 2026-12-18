let snapScriptPromise = null;

/**
 * Muat script resmi Midtrans Snap.js secara lazy hanya ketika proses checkout dibuka.
 */
export function loadMidtransSnap(snapJsUrl, clientKey) {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser window tidak tersedia."));
  }
  if (window.snap && typeof window.snap.pay === "function") {
    return Promise.resolve(window.snap);
  }
  if (!clientKey || !snapJsUrl) {
    return Promise.reject(new Error("Konfigurasi client_key Midtrans belum lengkap."));
  }
  if (snapScriptPromise) {
    return snapScriptPromise;
  }

  snapScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-maccalos-snap="1"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(window.snap));
      existing.addEventListener("error", () => reject(new Error("Gagal memuat Midtrans Snap.js.")));
      return;
    }

    const script = document.createElement("script");
    script.src = snapJsUrl;
    script.setAttribute("data-client-key", clientKey);
    script.setAttribute("data-maccalos-snap", "1");
    script.async = true;
    script.onload = () => {
      if (window.snap && typeof window.snap.pay === "function") {
        resolve(window.snap);
      } else {
        snapScriptPromise = null;
        reject(new Error("window.snap tidak terinisialisasi."));
      }
    };
    script.onerror = () => {
      snapScriptPromise = null;
      reject(new Error("Gagal memuat Midtrans Snap.js dari CDN Midtrans."));
    };
    document.body.appendChild(script);
  });

  return snapScriptPromise;
}

/**
 * Jalankan alur checkout terpusat (Midtrans Snap jika aktif, atau fallback Manual Invoice).
 */
export async function startWorkspaceCheckout({
  api,
  planCode,
  billingCycle = "yearly",
  onPaid,
  onPending,
  onError,
}) {
  const res = await api.post("/billing/checkout", {
    plan_code: planCode,
    billing_cycle: billingCycle,
  });

  const invoice = res.data?.data;
  const config = res.data?.config || {};

  if (invoice?.gateway === "midtrans" && invoice?.snap_token && config?.client_key) {
    try {
      const snap = await loadMidtransSnap(config.snap_js_url, config.client_key);
      snap.pay(invoice.snap_token, {
        onSuccess: async () => {
          try {
            const syncRes = await api.post(`/billing/invoices/${invoice.id}/refresh-status`);
            onPaid?.(syncRes.data?.data || invoice, config);
          } catch {
            onPaid?.(invoice, config);
          }
        },
        onPending: async () => {
          try {
            await api.post(`/billing/invoices/${invoice.id}/refresh-status`);
          } catch {
            // ignore
          }
          onPending?.(invoice, config);
        },
        onError: (err) => {
          onError?.(err?.status_message || "Pembayaran Midtrans gagal diproses.");
        },
        onClose: async () => {
          try {
            const syncRes = await api.post(`/billing/invoices/${invoice.id}/refresh-status`);
            if (syncRes.data?.data?.status === "paid") {
              onPaid?.(syncRes.data.data, config);
              return;
            }
          } catch {
            // ignore
          }
          onPending?.(invoice, config);
        },
      });
      return { invoice, config, mode: "snap" };
    } catch {
      if (invoice.payment_url) {
        window.open(invoice.payment_url, "_blank", "noopener,noreferrer");
      }
      onPending?.(invoice, config);
      return { invoice, config, mode: "redirect" };
    }
  }

  onPending?.(invoice, config);
  return { invoice, config, mode: "manual" };
}

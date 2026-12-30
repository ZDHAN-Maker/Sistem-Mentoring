/** Buka modal upgrade untuk fitur yang belum termasuk di paket mentor (lihat QuotaUpgradeModal). */
export const openUpgradePrompt = (message) =>
  window.dispatchEvent(new CustomEvent("maccalos:quota-exceeded", { detail: { limit: 0, message } }));

/**
 * Tujuan setelah masuk. Mentor yang memilih Pro atau Studio langsung diarahkan ke
 * halaman pembayaran; pemilih Starter memulai masa coba gratis di dashboard.
 */
export function getHomePath(role, search = "") {
  if (role !== "mentor") return role ? `/${role}-dashboard` : "/";

  const params = new URLSearchParams(search);
  const rawPlan = (params.get("plan") || localStorage.getItem("pending_subscription_plan") || "").toLowerCase();
  const plan = rawPlan === "mentorship" ? "studio" : rawPlan;

  if (["pro", "studio"].includes(plan)) {
    const rawBilling = params.get("billing") || localStorage.getItem("pending_billing_cycle") || "";
    const billing = rawBilling.toLowerCase() === "monthly" ? "monthly" : "yearly";
    return `/mentor-dashboard/settings?tab=workspace&checkout=${plan}&billing=${billing}`;
  }

  return "/mentor-dashboard";
}

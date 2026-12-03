import { getSettings } from "@/server/store";
import { paymentStatus } from "@/server/payments";
import { PaymentForm, SettingsForm } from "@/components/admin/Panels";

export default async function SettingsPage() {
  const [settings, payment] = await Promise.all([getSettings(), paymentStatus()]);
  return (
    <>
      <h1 className="text-3xl font-bold">Settings</h1>
      <p className="mb-8 mt-2 text-white/65">Online payment, contact details, the vision statement, social links and shipping charges.</p>
      <PaymentForm status={payment} />
      <h2 className="mb-6 mt-12 text-xl font-bold">Website details</h2>
      <SettingsForm initial={settings} />
    </>
  );
}

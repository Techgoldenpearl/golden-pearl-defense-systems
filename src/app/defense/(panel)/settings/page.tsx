import { getSettings } from "@/server/store";
import { adminPage } from "@/server/auth";
import { hiringStatus } from "@/server/hiring";
import { paymentStatus } from "@/server/payments";
import HiringForm from "@/components/admin/HiringForm";
import { PaymentForm, SettingsForm } from "@/components/admin/Panels";

// Checking the Google Drive connection can take a while.
export const maxDuration = 60;

export default async function SettingsPage() {
  await adminPage();
  const [settings, payment, hiring] = await Promise.all([getSettings(), paymentStatus(), hiringStatus()]);
  return (
    <>
      <h1 className="text-3xl font-bold">Settings</h1>
      <p className="mb-8 mt-2 text-white/65">Online payment, where job applications are saved, contact details, the vision statement, social links and shipping charges.</p>
      <PaymentForm status={payment} />
      <HiringForm status={hiring} whatsapp={settings.whatsapp} />
      <h2 className="mb-6 mt-12 text-xl font-bold">Website details</h2>
      <SettingsForm initial={settings} />
    </>
  );
}

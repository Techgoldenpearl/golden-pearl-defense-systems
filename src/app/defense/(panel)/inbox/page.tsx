import { getSubmissions } from "@/server/store";
import { adminPage } from "@/server/auth";
import { hiringStatus } from "@/server/hiring";
import { Inbox } from "@/components/admin/Panels";

// Saving an application to Google Drive from here can take a while.
export const maxDuration = 60;

export default async function InboxPage() {
  await adminPage();
  const [items, hiring] = await Promise.all([getSubmissions(), hiringStatus()]);
  return (
    <>
      <h1 className="text-3xl font-bold">Inbox</h1>
      <p className="mb-8 mt-2 text-white/65">Every enquiry and job application sent from the website is kept here. Enquiries also go to WhatsApp, and job applications to Google Drive.</p>
      <Inbox items={items} drive={hiring.ready} />
    </>
  );
}

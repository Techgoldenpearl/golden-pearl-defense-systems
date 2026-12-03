import { getSubmissions } from "@/server/store";
import { Inbox } from "@/components/admin/Panels";

export default async function InboxPage() {
  return (
    <>
      <h1 className="text-3xl font-bold">Inbox</h1>
      <p className="mb-8 mt-2 text-white/65">Every enquiry and job application sent from the website is kept here, as well as being sent to WhatsApp.</p>
      <Inbox items={await getSubmissions()} />
    </>
  );
}

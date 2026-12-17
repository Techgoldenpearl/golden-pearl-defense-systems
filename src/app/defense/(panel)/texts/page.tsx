import { adminPage } from "@/server/auth";
import { getTexts } from "@/server/store";
import { TextForm } from "@/components/admin/TextForm";

export default async function PageTextPage() {
  await adminPage();
  const saved = await getTexts();
  return (
    <>
      <h1 className="text-3xl font-bold">Page text</h1>
      <p className="mb-8 mt-2 max-w-3xl text-white/65">
        The headlines, introductions, buttons and search-engine titles of every page. Change a box and save; empty a box to get the original wording back. Headings are one line per row: start a row with * to set it in gold. Product lines, products, software, the team, careers, partners, the blog and the store are edited in their own sections.
      </p>
      <TextForm saved={saved} />
    </>
  );
}

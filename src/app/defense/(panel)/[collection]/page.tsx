import { notFound } from "next/navigation";
import { collectionDef, list, type CollectionKey } from "@/server/store";
import { adminPage } from "@/server/auth";
import { COLLECTIONS } from "@/lib/schemas";
import CollectionEditor from "@/components/admin/CollectionEditor";

export default async function CollectionPage({ params }: { params: Promise<{ collection: string }> }) {
  await adminPage();
  const { collection } = await params;
  if (!Object.prototype.hasOwnProperty.call(COLLECTIONS, collection)) notFound();
  const def = await collectionDef(collection as CollectionKey);
  const rows = (await list(collection as CollectionKey)) as unknown as ({ id: string } & Record<string, unknown>)[];
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">{def.title}</h1>
      <CollectionEditor name={collection} def={def} rows={rows} />
    </>
  );
}

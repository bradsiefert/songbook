import { readPublishedCatalog } from "@/lib/published/catalog";

export async function GET() {
  const catalog = await readPublishedCatalog();
  return Response.json(catalog);
}

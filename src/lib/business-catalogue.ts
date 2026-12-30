import { z } from "zod";
import { apiBaseUrl } from "./config";
import { entrySchema } from "./contracts";
export const businessCatalogueSchema = z.object({
  business: z.object({
    id: z.string().uuid(),
    slug: z.string(),
    name: z.string(),
    hours:z.array(z.object({day:z.string(),hours:z.string()})).default([]),delivery:z.boolean().default(false),coverage:z.string().default(""),website:z.string().default(""),catalogueCategories:z.array(z.string()).default([]), description:z.string().default(""), location:z.string().default(""), address:z.string().default(""), country:z.string().default("Malawi"), categories:z.array(z.string()).default([]), serviceAreas:z.array(z.string()).default([]), images:z.array(z.string()).default([]), contact:z.object({phone:z.string().optional(),whatsapp:z.string().optional()}).default({}), profile:z.unknown().nullable().optional(),

  }),
  items: z.array(entrySchema),
  nextCursor: z.string().nullable(),
});
export async function businessCatalogue(
  slug: string,
  cursor?: string,
  signal?: AbortSignal,
  filters: {q?:string;category?:string;type?:string} = {},
) {
  if (!apiBaseUrl) throw new Error("Catalogue is temporarily unavailable.");
  const params = new URLSearchParams({ limit: "24" });
  if (cursor) params.set("cursor", cursor);
  for(const [key,value] of Object.entries(filters)) if(value) params.set(key,value);
  const response = await fetch(
    `${apiBaseUrl}/api/v1/mobility/businesses/${encodeURIComponent(slug)}?${params}`,
    { ...(signal ? { signal } : {}), cache: "no-store" },
  );
  if (!response.ok)
    throw new Error(
      response.status === 404
        ? "This business is no longer available."
        : "Catalogue could not load. Please retry.",
    );
  return businessCatalogueSchema.parse(await response.json());
}

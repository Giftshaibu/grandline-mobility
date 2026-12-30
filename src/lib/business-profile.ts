import { z } from "zod";
export const businessProfileSchema = z.object({
  description: z.string().default(""),
  location: z.string().default(""),
  address: z.string().default(""),
  country: z.string().default("Malawi"),
  categories: z.array(z.string()).default([]),
  serviceAreas: z.array(z.string()).default([]),
  hours: z.array(z.object({ day: z.string(), hours: z.string() })).default([]),
  delivery: z.boolean().default(false),
  coverage: z.string().default(""),
  website: z.string().default(""),
  phone: z.string().default(""),
  whatsapp: z.string().default(""),
  publishPhone: z.boolean().default(false),
  mediaIds: z.array(z.string()).default([]),
});
export type BusinessProfile = z.infer<typeof businessProfileSchema>;
export const businessRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  version: z.number(),
  profile: businessProfileSchema,
  products: z
    .array(
      z.object({
        product: z.string(),
        status: z.string(),
        version: z.number().optional(),
      }),
    )
    .default([]),
  media: z
    .array(
      z.object({
        id: z.string(),
        originalFilename: z.string(),
        status: z.string(),
      }),
    )
    .default([]),
});
export const businessProfileResponse = z.object({
  business: businessRecordSchema,
});

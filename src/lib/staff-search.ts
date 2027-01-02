import { z } from "zod";
export const providerStatuses = [
  "all",
  "pending",
  "changes_requested",
  "approved",
  "rejected",
  "draft",
] as const;
export const rideStatuses = [
  "requested",
  "availability-check",
  "quoted",
  "accepted",
  "assigned",
  "in-progress",
  "completed",
  "cancelled",
] as const;
export const staffSearchSchema = z.object({
  section: z
    .enum([
      "overview",
      "requests",
      "bookings",
      "providers",
      "businesses",
      "listings",
      "billing",
      "audit",
      "settings",
    ])
    .catch("overview")
    .default("overview"),
  view: z
    .enum(["enquiries", "coordination"])
    .catch("enquiries")
    .default("enquiries"),
  status: z
    .enum([...providerStatuses, ...rideStatuses])
    .optional()
    .catch(undefined),
  participation: z.enum(["enabled", "suspended"]).optional().catch(undefined),
  tab: z
    .enum(["profile", "catalogue", "enquiries", "billing", "history"])
    .default("profile")
    .catch("profile"),
  businessId: z.string().uuid().optional().catch(undefined),
  record: z.string().uuid().optional().catch(undefined),
  cursor: z.string().min(1).max(1000).optional().catch(undefined),
  actor: z.string().max(64).optional().catch(undefined),
  action: z.string().max(40).optional().catch(undefined),
  type: z.string().max(30).optional().catch(undefined),
  auditStatus: z.string().max(30).optional().catch(undefined),
  from: z.string().max(40).optional().catch(undefined),
  to: z.string().max(40).optional().catch(undefined),
  q: z.string().trim().max(120).optional().catch(undefined),
});
export type StaffSearch = z.infer<typeof staffSearchSchema>;
export function parseStaffSearch(value: unknown): StaffSearch {
  return staffSearchSchema.parse(value);
}
export function staffLabel(value: string) {
  return value
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/^./, (c) => c.toUpperCase());
}

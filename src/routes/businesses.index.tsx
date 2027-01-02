import { normalizeSearch } from "../lib/contracts";
import { createFileRoute } from "@tanstack/react-router";
import { BusinessBrowser } from "../components/business-browser";
export const Route = createFileRoute("/businesses/")({
  validateSearch: (value) => ({
    ...normalizeSearch(value),
    ...(typeof value["type"] === "string" ? { type: value["type"] } : {}),
  }),
  head: () => ({ meta: [{ title: "Businesses | Grandline" }] }),
  component: BusinessBrowser,
});

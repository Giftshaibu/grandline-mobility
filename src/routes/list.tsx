import { createFileRoute } from "@tanstack/react-router";
import { MobilityApplicationFlow } from "../components/mobility-application";
export const Route = createFileRoute("/list")({
  head: () => ({
    meta: [
      { title: "Get listed — Grandline Mobility" },
      {
        name: "description",
        content:
          "List vehicle hire, transport, logistics, motorcycle, Kabaza or taxi services.",
      },
    ],
  }),
  component: MobilityApplicationFlow,
});

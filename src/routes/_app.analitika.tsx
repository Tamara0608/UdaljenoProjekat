import { createFileRoute } from "@tanstack/react-router";
import { AnalyticsPage } from "@/components/pages/AnalyticsPage";

export const Route = createFileRoute("/_app/analitika")({
  head: () => ({ meta: [{ title: "Analitika — NOISE LAB" }] }),
  component: AnalyticsPage,
});
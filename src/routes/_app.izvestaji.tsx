import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/components/pages/ReportsPage";

export const Route = createFileRoute("/_app/izvestaji")({
  head: () => ({ meta: [{ title: "Izveštaji — NOISE LAB" }] }),
  component: ReportsPage,
});
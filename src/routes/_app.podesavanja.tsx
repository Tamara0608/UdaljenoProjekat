import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/components/pages/SettingsPage";

export const Route = createFileRoute("/_app/podesavanja")({
  head: () => ({ meta: [{ title: "Podešavanja — NOISE LAB" }] }),
  component: SettingsPage,
});
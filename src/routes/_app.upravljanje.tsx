import { createFileRoute } from "@tanstack/react-router";
import { DeviceControlPage } from "@/components/pages/DeviceControlPage";

export const Route = createFileRoute("/_app/upravljanje")({
  head: () => ({ meta: [{ title: "Upravljanje uređajem — NOISE LAB" }] }),
  component: DeviceControlPage,
});
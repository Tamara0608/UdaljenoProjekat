import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/pages/LoginPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Prijava — NOISE LAB" },
      { name: "description", content: "Prijavite se na daljinsku laboratoriju za monitoring buke." },
      { property: "og:title", content: "Prijava — NOISE LAB" },
      { property: "og:description", content: "Prijavite se na daljinsku laboratoriju za monitoring buke." },
    ],
  }),
  component: LoginPage,
});

import type { Metadata } from "next";
import { CircleStudio } from "@/components/circles/CircleStudio";
import "@/styles/circles.css";

export const metadata: Metadata = {
  title: "Give your circle a place of its own | New Future Bank",
  description: "Create a local circle’s identity, preview its welcome page, and make invitations that feel like your community. Part of New Future Bank.",
};

export default function CirclesPage() { return <CircleStudio />; }

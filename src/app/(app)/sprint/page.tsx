import type { Metadata } from "next";
import { SprintClient } from "./sprint-client";

export const metadata: Metadata = { title: "Sprint" };

export default function SprintPage() {
  return <SprintClient />;
}

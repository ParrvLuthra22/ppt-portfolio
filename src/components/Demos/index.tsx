"use client";
import { useDeck } from "@/components/Deck/useDeck";
import { VesperDemo } from "./VesperDemo";

/** The mini-demo the current scene offers right now (mounted only while it is offered). */
export function Demos() {
  const demo = useDeck((s) => (s.status === "ready" ? s.demo : null));
  if (demo === "vesper") return <VesperDemo />;
  return null;
}

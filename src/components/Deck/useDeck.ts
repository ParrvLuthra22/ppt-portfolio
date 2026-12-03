"use client";
import { useSyncExternalStore } from "react";
import { deckStore, type DeckSnapshot } from "@/engine/store";

/** Subscribe to one slice of deck UI state. */
export function useDeck<T>(select: (s: DeckSnapshot) => T): T {
  return useSyncExternalStore(
    deckStore.subscribe,
    () => select(deckStore.get()),
    () => select(deckStore.getServer()),
  );
}

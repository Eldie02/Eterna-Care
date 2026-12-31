"use client";

import { useEffect } from "react";

const CHANNEL_NAME = "eternacare-mysql-sync";
const WINDOW_EVENT = "eternacare:mysql-sync";

export function emitDatabaseSync(topic = "all"): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(WINDOW_EVENT, { detail: { topic } }));
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const bc = new BroadcastChannel(CHANNEL_NAME);
      bc.postMessage({ topic });
      bc.close();
    } catch {
      // Ignore if BroadcastChannel is unavailable
    }
  }
}

export function useDatabaseSync(onSync: () => void): void {
  useEffect(() => {
    const handleWindow = () => onSync();
    window.addEventListener(WINDOW_EVENT, handleWindow);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        bc = new BroadcastChannel(CHANNEL_NAME);
        bc.onmessage = () => onSync();
      } catch {
        bc = null;
      }
    }

    return () => {
      window.removeEventListener(WINDOW_EVENT, handleWindow);
      if (bc) bc.close();
    };
  }, [onSync]);
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { deriveStatus, isWakeLockSupported, type WakeLockStatus } from "@/lib/wakeLockUtils";

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

interface WakeLockNavigator {
  wakeLock: {
    request: (type: "screen") => Promise<WakeLockSentinelLike>;
  };
}

export interface ScreenWakeLockState {
  supported: boolean;
  status: WakeLockStatus;
  toggle: () => void;
}

export function useScreenWakeLock(): ScreenWakeLockState {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState(false);
  const enabledRef = useRef(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const supportedRef = useRef(false);
  const mountedRef = useRef(true);

  const release = useCallback(async () => {
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;
    if (sentinel) {
      try {
        await sentinel.release();
      } catch {
        // lock may already be released by the browser
      }
    }
  }, []);

  const acquire = useCallback(async () => {
    if (!supportedRef.current || typeof document === "undefined" || document.visibilityState === "hidden") {
      return;
    }
    if (sentinelRef.current) return;

    const nav = navigator as WakeLockNavigator;
    try {
      const sentinel = await nav.wakeLock.request("screen");
      sentinelRef.current = sentinel;
      if (!mountedRef.current) {
        await release();
        return;
      }
      setError(false);
    } catch {
      sentinelRef.current = null;
      if (mountedRef.current) {
        enabledRef.current = false;
        setEnabled(false);
        setError(true);
      }
    }
  }, [release]);

  useEffect(() => {
    mountedRef.current = true;
    const isSupported = isWakeLockSupported(typeof navigator !== "undefined" ? navigator : undefined);
    supportedRef.current = isSupported;
    setSupported(isSupported);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        sentinelRef.current = null;
      } else if (enabledRef.current && supportedRef.current) {
        void acquire();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      mountedRef.current = false;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      enabledRef.current = false;
      void release();
    };
  }, [acquire, release]);

  const toggle = useCallback(() => {
    if (!supportedRef.current) return;
    if (enabledRef.current) {
      enabledRef.current = false;
      setEnabled(false);
      setError(false);
      void release();
    } else {
      enabledRef.current = true;
      setEnabled(true);
      setError(false);
      void acquire();
    }
  }, [acquire, release]);

  return {
    supported,
    status: deriveStatus({ supported, enabled, error }),
    toggle,
  };
}

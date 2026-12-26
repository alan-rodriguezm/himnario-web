export type WakeLockStatus = "off" | "active" | "unsupported" | "error";

export interface NavigatorLike {
  wakeLock?: {
    request: (type: "screen") => Promise<unknown>;
  };
}

export function isWakeLockSupported(navigatorLike: unknown): boolean {
  if (typeof navigatorLike !== "object" || navigatorLike === null) {
    return false;
  }
  const wakeLock = (navigatorLike as NavigatorLike).wakeLock;
  return typeof wakeLock?.request === "function";
}

export function deriveStatus({
  supported,
  enabled,
  error,
}: {
  supported: boolean;
  enabled: boolean;
  error: boolean;
}): WakeLockStatus {
  if (!supported) return "unsupported";
  if (error) return "error";
  return enabled ? "active" : "off";
}

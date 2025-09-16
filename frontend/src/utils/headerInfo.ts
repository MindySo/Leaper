export type UserRole = "INFLUENCER" | "ADVERTISER";

export interface HeaderInfo {
  role: UserRole;
  displayName: string;
  avatarUrl: string | null;
}

const STORAGE_KEY = "headerInfo";
const LEGACY_ROLE_KEY = "role";
export const HEADERINFO_EVENT = "headerInfo:changed";

const isBrowser = () =>
  typeof window !== "undefined" && typeof localStorage !== "undefined";

export function setHeaderInfo(info: HeaderInfo) {
  if (!isBrowser()) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(info));
  localStorage.setItem(LEGACY_ROLE_KEY, info.role);
  window.dispatchEvent(new CustomEvent(HEADERINFO_EVENT));
}

export function getHeaderInfo(): HeaderInfo | null {
  if (!isBrowser()) return null;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const obj = JSON.parse(raw);
      if (
        obj &&
        (obj.role === "INFLUENCER" || obj.role === "ADVERTISER") &&
        typeof obj.displayName === "string"
      ) {
        return {
          role: obj.role,
          displayName: obj.displayName,
          avatarUrl: obj.avatarUrl ?? null,
        };
      }
    } catch {}
  }
  const legacyRole = localStorage.getItem(LEGACY_ROLE_KEY) as
    | UserRole
    | null;
  if (legacyRole === "INFLUENCER" || legacyRole === "ADVERTISER") {
    const fallback: HeaderInfo = {
      role: legacyRole,
      displayName: "",
      avatarUrl: null,
    };
    setHeaderInfo(fallback);
    return fallback;
  }
  return null;
}

export function clearHeaderInfo() {
  if (!isBrowser()) return;
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(LEGACY_ROLE_KEY);
  window.dispatchEvent(new CustomEvent(HEADERINFO_EVENT));
}

export function getUserRole(): UserRole | null {
  return getHeaderInfo()?.role ?? null;
}

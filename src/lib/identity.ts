// Anonymous identity kept in this browser so a player gets back the same seat after reconnecting.
export interface Identity { playerId: string; token: string }
export interface Profile { name: string; avatar: string | null }

const ID_KEY = "rdc:identity";
const PROFILE_KEY = "rdc:profile";
const AGE_KEY = "rdc:age-ok";

export function getIdentity(): Identity {
  const raw = localStorage.getItem(ID_KEY);
  if (raw) {
    try {
      const v = JSON.parse(raw) as Identity;
      if (v.playerId && v.token) return v;
    } catch { /* recria abaixo */ }
  }
  const v = { playerId: crypto.randomUUID(), token: crypto.randomUUID() };
  localStorage.setItem(ID_KEY, JSON.stringify(v));
  return v;
}

export function getProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

/** Returns false when the photo did not fit in device storage (kept only for this session). */
export function saveProfile(p: Profile): boolean {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
    return true;
  } catch {
    sessionProfile = p;
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify({ ...p, avatar: null })); } catch { /* ignore */ }
    return false;
  }
}
let sessionProfile: Profile | null = null;
export function getSessionProfile(): Profile | null {
  return sessionProfile ?? getProfile();
}

export const ageConfirmed = () => localStorage.getItem(AGE_KEY) === "1";
export const confirmAge = () => localStorage.setItem(AGE_KEY, "1");

export function meFor(): (Identity & Profile) | null {
  const p = getSessionProfile();
  if (!p?.name) return null;
  return { ...getIdentity(), ...p };
}

/** Shrinks a photo to a small square JPEG data URL. */
export async function compressImage(file: File, size = 160): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    const m = Math.min(img.width, img.height);
    ctx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size);
    return c.toDataURL("image/jpeg", 0.72);
  } finally {
    URL.revokeObjectURL(url);
  }
}

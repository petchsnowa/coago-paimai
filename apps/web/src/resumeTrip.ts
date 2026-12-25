// Store only the public trip ID, never an identity, credential, or booking intent.
const key = "paimai:resume-trip:v1";
const ttl = 15 * 60 * 1000;
const validId = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function rememberTrip(id: string) {
  if (!validId(id)) return;
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({ id, expiresAt: Date.now() + ttl }),
    );
  } catch {
    // Browsing and login remain available if the browser denies storage.
  }
}
export function takeRememberedTrip(): string | null {
  try {
    const raw = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (
      !value ||
      typeof value !== "object" ||
      !("id" in value) ||
      !("expiresAt" in value)
    )
      return null;
    const now = Date.now();
    return validId(value.id) &&
      typeof value.expiresAt === "number" &&
      Number.isFinite(value.expiresAt) &&
      value.expiresAt > now &&
      value.expiresAt <= now + ttl
      ? value.id
      : null;
  } catch {
    return null;
  }
}

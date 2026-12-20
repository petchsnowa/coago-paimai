import { parseTestOrigin, type Origin } from "../remote/config";

/** Pin both staging write paths to the independently configured pilot database. */
export function requirePilotDatabase(
  connection: string,
  expectedHost: string | undefined,
): Origin {
  const host = expectedHost?.trim().toLowerCase();
  if (
    !host ||
    !/^ep-[a-z\d-]+\.[a-z\d.-]+\.neon\.tech$/.test(host) ||
    host.includes("-pooler")
  ) {
    throw new Error("STAGING_DIRECT_DATABASE_HOST_REQUIRED");
  }
  const origin = parseTestOrigin(connection);
  if (origin.host !== host || origin.database !== "coago_test") {
    throw new Error("STAGING_DATABASE_TARGET_MISMATCH");
  }
  return origin;
}

import { describe, expect, it } from "vitest";
import { requirePilotDatabase } from "../scripts/staging/target";

const pilot = "ep-pai-pilot.example.neon.tech";
const dsn = (host: string, name = "coago_test") =>
  `postgresql://pilot:synthetic@${host}/${name}?sslmode=require`;

describe("pilot deployment database guard", () => {
  it("requires an independently configured Direct endpoint", () => {
    expect(() => requirePilotDatabase(dsn(pilot), undefined)).toThrow(
      "STAGING_DIRECT_DATABASE_HOST_REQUIRED",
    );
    expect(() =>
      requirePilotDatabase(dsn(pilot), "ep-pai-pilot-pooler.example.neon.tech"),
    ).toThrow("STAGING_DIRECT_DATABASE_HOST_REQUIRED");
  });
  it("rejects a different endpoint and the live database name", () => {
    expect(() =>
      requirePilotDatabase(dsn("ep-live.example.neon.tech"), pilot),
    ).toThrow("STAGING_DATABASE_TARGET_MISMATCH");
    expect(() => requirePilotDatabase(dsn(pilot, "neondb"), pilot)).toThrow(
      "STAGING_DATABASE_TARGET_MISMATCH",
    );
  });
  it("accepts only the pinned pilot target", () => {
    expect(requirePilotDatabase(dsn(pilot), pilot)).toMatchObject({
      host: pilot,
      database: "coago_test",
    });
  });
});

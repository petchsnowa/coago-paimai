import { expect, it } from "vitest";
import {
  fareViolation,
  resolveFareGuide,
} from "../apps/api/src/trips/fare-guide";
import { stageFareBindings } from "../scripts/staging/fare-fixture";

const now = new Date("2030-01-01T18:00:00Z");
const route = {
  originProvince: "แม่ฮ่องสอน" as const,
  destinationProvince: "เชียงใหม่" as const,
  pickupPoint: "ปาย (ท่ารถ) ทดสอบ",
  dropoffPoint: "สถานีขนส่งอาเขตเชียงใหม่ ทดสอบ",
  departureAt: "2030-01-03T02:00:00Z",
};
it("enables an expiring synthetic cap only for explicitly labelled staging routes", () => {
  const env = { ENVIRONMENT: "staging", ...stageFareBindings(now) };
  expect(resolveFareGuide(env, route, now)).toMatchObject({
    fareSatang: 20000,
    sourceName: "ราคาสมมติสำหรับทดสอบเท่านั้น",
    verifiedDate: "2030-01-02",
    validThrough: "2030-01-05",
  });
  expect(
    fareViolation(env, { ...route, contributionSatang: 20001 }, now),
  ).toMatchObject({ error: "fare_cap_exceeded" });
  expect(
    fareViolation(env, { ...route, contributionSatang: 15000 }, now),
  ).toBeNull();
  expect(
    resolveFareGuide(env, { ...route, pickupPoint: "ปาย (ท่ารถ)" }, now),
  ).toBeNull();
  expect(
    resolveFareGuide(
      env,
      { ...route, departureAt: "2030-01-06T01:00:00Z" },
      now,
    ),
  ).toBeNull();
});
it("covers the existing synthetic trip smoke fixture without using real station fares", () => {
  const env = { ENVIRONMENT: "staging", ...stageFareBindings(now) };
  expect(
    resolveFareGuide(
      env,
      {
        originProvince: "กรุงเทพมหานคร",
        destinationProvince: "เชียงใหม่",
        pickupPoint: "จุดนัดรับสำหรับทดสอบ",
        dropoffPoint: "จุดส่งสำหรับทดสอบ",
        departureAt: route.departureAt,
      },
      now,
    )?.fareSatang,
  ).toBe(20000);
});

it("exposes the exact release and no-index marker on staging SPA assets", async () => {
  const { createApp } = await import("../apps/api/src/index");
  const release = "a".repeat(40);
  const r = await createApp().request(
    "https://coago.test/paimai/post",
    {},
    {
      ENVIRONMENT: "staging",
      RELEASE_COMMIT: release,
      ASSETS: { fetch: async () => new Response("test screen") },
    },
  );
  expect(r.status).toBe(200);
  expect(r.headers.get("X-COAGO-Release")).toBe(release);
  expect(r.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
});

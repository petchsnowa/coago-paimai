import { expect, it, vi } from "vitest";
import { tripRoutes } from "../apps/api/src/trips/routes";
import type { TripStore } from "../apps/api/src/trips/store";
import { postgresAuthStore } from "../apps/api/src/auth/store";
const now = new Date("2030-01-01T00:00:00Z");
const owner = "123e4567-e89b-42d3-a456-426614174000";
const tripId = "123e4567-e89b-42d3-a456-426614174001";
const draft = {
  requestId: "123e4567-e89b-42d3-a456-426614174002",
  originProvince: "เชียงใหม่",
  destinationProvince: "แม่ฮ่องสอน",
  departureAt: "2030-01-02T03:30:00Z",
  pickupPoint: "สถานีขนส่งอาเขตเชียงใหม่",
  dropoffPoint: "ปาย (ท่ารถ) จุดนัดพบหน้าสถานี",
  seats: 2,
  vehicleModel: "Toyota Corolla",
  vehicleColor: "ขาว",
  contributionSatang: 15000,
};
const catalog = JSON.stringify([
  {
    id: "test-chiang-mai-pai",
    originProvince: draft.originProvince,
    destinationProvince: draft.destinationProvince,
    pickupPoint: draft.pickupPoint,
    dropoffPoint: "ปาย (ท่ารถ)",
    fareSatang: 15000,
    sourceName: "Synthetic reference only",
    sourceUrl: "https://example.test/fare",
    verifiedDate: "2030-01-01",
    validThrough: "2030-01-03",
  },
]);
function setup(override: Record<string, string> = {}) {
  const store: TripStore = {
    list: vi.fn(),
    create: vi.fn(async (_owner, input) => {
      const { requestId: key, ...fields } = input;
      void key;
      return {
        created: true,
        trip: {
          ...fields,
          id: tripId,
          version: 1,
          bookedSeats: 0,
          status: "active",
          cancellationReason: null,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        },
      };
    }),
    update: vi.fn(),
    cancel: vi.fn(),
  };
  const auth = {
    ...postgresAuthStore("unused"),
    getSession: vi.fn().mockResolvedValue({
      user: { id: owner, displayName: "Test" },
      csrfToken: "b".repeat(64),
    }),
  };
  const app = tripRoutes({
    store: () => store,
    authStore: () => auth,
    now: () => now,
  });
  const env = {
    ENVIRONMENT: "test",
    DATABASE_URL: "test",
    APP_ORIGIN: "https://coago.test",
    LINE_CHANNEL_ID: "123456",
    LINE_CHANNEL_SECRET: "test",
    LINE_CALLBACK_URL: "https://coago.test/api/auth/line/callback",
    PAIMAI_FARE_GUIDE_REQUIRED: "true",
    PAIMAI_FARE_REFERENCES: catalog,
    ...override,
  };
  const headers = {
    Cookie: `__Host-coago_session=${"a".repeat(64)}`,
    Origin: "https://coago.test",
    "X-CSRF-Token": "b".repeat(64),
    "Content-Type": "application/json",
  };
  const send = (body: unknown) =>
    app.request(
      "https://coago.test/",
      { method: "POST", headers, body: JSON.stringify(body) },
      env,
    );
  return { send, store, app, env, headers };
}
it("rejects owner-entered share above route reference before writing any trip", async () => {
  const { send, store } = setup();
  const r = await send({ ...draft, contributionSatang: 15001 });
  expect(r.status).toBe(400);
  expect(await r.json()).toMatchObject({
    error: "fare_cap_exceeded",
    capSatang: 15000,
  });
  expect(store.create).not.toHaveBeenCalled();
});
it("rejects a paid trip with no verified route instead of guessing by province", async () => {
  const { send, store } = setup();
  const r = await send({ ...draft, dropoffPoint: "แม่ฮ่องสอน (ท่ารถ)" });
  expect(r.status).toBe(400);
  expect(await r.json()).toMatchObject({ error: "fare_reference_unavailable" });
  expect(store.create).not.toHaveBeenCalled();
});
it("rejects stale references and never prevents a free trip purely because reference is missing", async () => {
  const { send, store } = setup({
    PAIMAI_FARE_REFERENCES: catalog.replace("2030-01-03", "2030-01-01"),
  });
  expect((await send(draft)).status).toBe(400);
  expect((await send({ ...draft, contributionSatang: 0 })).status).toBe(201);
  expect(store.create).toHaveBeenCalledTimes(1);
});
it("accepts owner-entered value at or below reference cap", async () => {
  const { send } = setup();
  expect((await send(draft)).status).toBe(201);
  expect((await send({ ...draft, contributionSatang: 5000 })).status).toBe(201);
});
it("publishes the current guide without accepting a client-supplied price as authority", async () => {
  const { app, env, headers } = setup();
  const q = new URLSearchParams({
    originProvince: draft.originProvince,
    destinationProvince: draft.destinationProvince,
    pickupPoint: draft.pickupPoint,
    dropoffPoint: draft.dropoffPoint,
    departureAt: draft.departureAt,
  });
  const r = await app.request(
    "https://coago.test/fare-guide?" + q,
    { headers },
    env,
  );
  expect(r.status).toBe(200);
  expect(await r.json()).toMatchObject({
    required: true,
    guide: { fareSatang: 15000, id: "test-chiang-mai-pai" },
  });
});
it("rejects an edited fare above the verified cap without calling update", async () => {
  const { app, env, headers, store } = setup();
  const { requestId, ...fields } = draft;
  void requestId;
  const r = await app.request(
    "https://coago.test/" + tripId,
    {
      method: "PUT",
      headers,
      body: JSON.stringify({
        ...fields,
        version: 1,
        contributionSatang: 15001,
      }),
    },
    env,
  );
  expect(r.status).toBe(400);
  expect(await r.json()).toMatchObject({ error: "fare_cap_exceeded" });
  expect(store.update).not.toHaveBeenCalled();
});
it("uses the lowest verified standard fare for exact same station pair", async () => {
  const base = JSON.parse(catalog)[0];
  const { send } = setup({
    PAIMAI_FARE_REFERENCES: JSON.stringify([
      base,
      { ...base, id: "test-lower", fareSatang: 12000 },
    ]),
  });
  const r = await send({ ...draft, contributionSatang: 12001 });
  expect(r.status).toBe(400);
  expect(await r.json()).toMatchObject({ capSatang: 12000 });
});

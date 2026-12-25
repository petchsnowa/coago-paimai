import { z } from "zod";
import { provinces, fareGuideSchema, bangkokDate } from "@coago/contracts";
import type { Bindings } from "../bindings";

export const fareRouteSchema = z
  .object({
    originProvince: z.enum(provinces),
    destinationProvince: z.enum(provinces),
    pickupPoint: z.string().trim().min(1).max(200),
    dropoffPoint: z.string().trim().min(1).max(200),
    departureAt: z.string().datetime({ offset: true }),
  })
  .strict();
const referenceSchema = fareRouteSchema
  .omit({ departureAt: true })
  .extend(fareGuideSchema.shape)
  .strict();
type Route = z.infer<typeof fareRouteSchema>;
export type FareReference = z.infer<typeof referenceSchema>;

// Only server-configured verified references are accepted. Never use an
// unverified price submitted by an owner, a province-wide guess, or an expired fare.
export const fareGuideRequired = (env: Bindings) =>
  env.ENVIRONMENT === "production" || env.PAIMAI_FARE_GUIDE_REQUIRED === "true";
function matchesPoint(point: string, expected: string) {
  return point === expected || point.startsWith(expected + " ");
}
export function resolveFareGuide(
  env: Bindings,
  route: Route,
  now: Date,
): FareReference | null {
  if (!fareGuideRequired(env)) return null;
  const parsed = fareRouteSchema.safeParse({
    originProvince: route.originProvince,
    destinationProvince: route.destinationProvince,
    pickupPoint: route.pickupPoint,
    dropoffPoint: route.dropoffPoint,
    departureAt: route.departureAt,
  });
  if (!parsed.success) return null;
  const clean = parsed.data;
  let references: FareReference[];
  try {
    references = z
      .array(referenceSchema)
      .max(500)
      .parse(JSON.parse(env.PAIMAI_FARE_REFERENCES ?? "[]"));
  } catch {
    return null;
  }
  const currentDate = bangkokDate(now.toISOString()),
    tripDate = bangkokDate(clean.departureAt);
  return (
    references
      .filter(
        (r) =>
          r.originProvince === clean.originProvince &&
          r.destinationProvince === clean.destinationProvince &&
          matchesPoint(clean.pickupPoint, r.pickupPoint) &&
          matchesPoint(clean.dropoffPoint, r.dropoffPoint) &&
          r.verifiedDate <= currentDate &&
          r.validThrough >= currentDate &&
          r.validThrough >= tripDate,
      )
      .sort(
        (a, b) => a.fareSatang - b.fareSatang || a.id.localeCompare(b.id),
      )[0] ?? null
  );
}
export function fareViolation(
  env: Bindings,
  route: Route & { contributionSatang: number },
  now: Date,
) {
  if (!fareGuideRequired(env) || route.contributionSatang === 0) return null;
  const guide = resolveFareGuide(env, route, now);
  if (!guide) return { error: "fare_reference_unavailable" };
  return route.contributionSatang > guide.fareSatang
    ? { error: "fare_cap_exceeded", capSatang: guide.fareSatang }
    : null;
}

import { z } from "zod";
import { travelDateSchema } from "./discovery";
export const fareGuideSchema = z.object({
  id: z.string().min(1).max(100),
  fareSatang: z.number().int().positive().max(1000000),
  sourceName: z.string().min(1).max(200),
  sourceUrl: z.url({ protocol: /^https$/ }),
  verifiedDate: travelDateSchema,
  validThrough: travelDateSchema,
});
export const fareGuideResponseSchema = z.object({
  required: z.literal(true),
  guide: fareGuideSchema.nullable(),
});
export type FareGuide = z.infer<typeof fareGuideSchema>;

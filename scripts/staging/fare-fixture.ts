import { bangkokDate } from "@coago/contracts";

// Disposable, explicitly labelled test routes only. Never use these as actual fares.
export function stageFareBindings(now: Date) {
  const routes = [
    {
      originProvince: "กรุงเทพมหานคร",
      destinationProvince: "เชียงใหม่",
      pickupPoint: "จุดนัดรับสำหรับทดสอบ",
      dropoffPoint: "จุดส่งสำหรับทดสอบ",
    },
    {
      originProvince: "แม่ฮ่องสอน",
      destinationProvince: "เชียงใหม่",
      pickupPoint: "ปาย (ท่ารถ) ทดสอบ",
      dropoffPoint: "สถานีขนส่งอาเขตเชียงใหม่ ทดสอบ",
    },
    {
      originProvince: "เชียงใหม่",
      destinationProvince: "แม่ฮ่องสอน",
      pickupPoint: "สถานีขนส่งอาเขตเชียงใหม่ ทดสอบ",
      dropoffPoint: "ปาย (ท่ารถ) ทดสอบ",
    },
  ];
  return {
    PAIMAI_FARE_GUIDE_REQUIRED: "true",
    PAIMAI_FARE_REFERENCES: JSON.stringify(
      routes.map((route, i) => ({
        ...route,
        id: "synthetic-test-" + i,
        fareSatang: 20000,
        sourceName: "ราคาสมมติสำหรับทดสอบเท่านั้น",
        sourceUrl: "https://example.invalid/synthetic-test",
        verifiedDate: bangkokDate(now.toISOString()),
        validThrough: bangkokDate(
          new Date(now.getTime() + 3 * 86400000).toISOString(),
        ),
      })),
    ),
  };
}

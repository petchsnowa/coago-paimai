import type { ReactNode } from "react";

// Pilot suggestions only: named public stops, not coordinates or live services.
// Sources: BKS 16 Nov 2026 announcement; Prempracha stations directory.
// Other provinces always support a manually entered meeting point.
const stationChoices: Record<string, readonly string[]> = {
  กรุงเทพมหานคร: ["สถานีขนส่งผู้โดยสารกรุงเทพ (หมอชิต 2)"],
  เชียงใหม่: ["สถานีขนส่งอาเขตเชียงใหม่", "สถานีช้างเผือก"],
  แม่ฮ่องสอน: [
    "ปาย (ท่ารถ)",
    "แม่ฮ่องสอน (ท่ารถ)",
    "ปางมะผ้า (ท่ารถ)",
    "แม่สะเรียง (ท่ารถ)",
    "ขุนยวม (ท่ารถ)",
  ],
};
export default function StationField({
  kind = "dropoff",
  province,
  value,
  onChange,
  error,
}: {
  kind?: "pickup" | "dropoff";
  province: string;
  value: string;
  onChange: (value: string) => void;
  error?: ReactNode;
}) {
  const id = kind === "pickup" ? "trip-pickupPoint" : "trip-dropoffPoint";
  const label = kind === "pickup" ? "จุดนัดรับ" : "จุดส่ง";
  const choices = stationChoices[province] ?? [];
  const selected =
    choices.find((s) => value === s || value.startsWith(s + " ")) ?? "";
  return (
    <div className="trip-field station-fields">
      {choices.length > 0 && (
        <label>
          เลือกสถานีขนส่ง{kind === "pickup" ? "ต้นทาง" : "ปลายทาง"}
          <select
            value={selected}
            onChange={(e) => {
              if (e.target.value) onChange(e.target.value);
            }}
          >
            <option value="">กรอก{label}เอง / เลือกสถานี</option>
            {choices.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      )}
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        maxLength={200}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={id + "-help"}
      />
      <p className="field-help" id={id + "-help"}>
        เลือกสถานีหรือกรอก{label}เอง เพิ่มประตูหรือจุดนัดพบได้
        กรุณาตกลงจุดนัดหมายให้ชัดเจน
      </p>
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

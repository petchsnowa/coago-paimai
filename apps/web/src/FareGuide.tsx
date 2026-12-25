import { useEffect, useState } from "react";
import {
  fareGuideResponseSchema,
  type FareGuide as Guide,
} from "@coago/contracts";
type Result = {
  state: "disabled" | "incomplete" | "loading" | "unavailable" | "ready";
  guide: Guide | null;
};
export function useFareGuide(query: string, enabled: boolean): Result {
  const [result, setResult] = useState<{ query: string; result: Result }>();
  useEffect(() => {
    if (!enabled || !query) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch("/api/trips/fare-guide?" + query, {
        credentials: "same-origin",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
      })
        .then(async (r) => {
          if (!r.ok) throw Error();
          return fareGuideResponseSchema.parse(await r.json());
        })
        .then((d) => {
          if (!controller.signal.aborted)
            setResult({
              query,
              result: {
                state: d.guide ? "ready" : "unavailable",
                guide: d.guide,
              },
            });
        })
        .catch(() => {
          if (!controller.signal.aborted)
            setResult({ query, result: { state: "unavailable", guide: null } });
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, enabled]);
  if (!enabled) return { state: "disabled", guide: null };
  if (!query) return { state: "incomplete", guide: null };
  return result?.query === query
    ? result.result
    : { state: "loading", guide: null };
}
export function FareGuideNotice({
  result,
  contributionSatang,
}: {
  result: Result;
  contributionSatang: number;
}) {
  if (result.state === "disabled") return null;
  return (
    <div className="fare-guide" aria-label="ค่าแชร์อ้างอิง">
      <strong>ราคาอ้างอิงรถสาธารณะ</strong>
      {result.state === "incomplete" ? (
        <p>เลือกเส้นทาง จุดรับ–ส่ง และวันเดินทางก่อนคำนวณราคา</p>
      ) : result.state === "loading" ? (
        <p role="status">กำลังตรวจราคาอ้างอิง…</p>
      ) : result.guide ? (
        <>
          <p className="fare-cap">
            เพดาน {(result.guide.fareSatang / 100).toFixed(2)} บาท/คน
          </p>
          <p>
            {result.guide.sourceName} · ตรวจ {result.guide.verifiedDate} ·
            ใช้ได้ถึง {result.guide.validThrough}
          </p>
          <a href={result.guide.sourceUrl} target="_blank" rel="noreferrer">
            ดูแหล่งราคาอ้างอิง
          </a>
          <p>
            เจ้าของรถกรอกค่าแชร์เองได้ แต่ไม่เกินเพดานนี้และต้นทุนที่หารต่อคน
          </p>
          {contributionSatang > result.guide.fareSatang && (
            <p role="alert">ค่าแชร์เกินเพดาน กรุณาลดราคา</p>
          )}
        </>
      ) : (
        <p role="status">
          ยังไม่มีราคาอ้างอิงที่ตรวจสอบได้ · ลงเที่ยวฟรีได้ (0 บาท)
          หากข้อมูลอื่นครบ
        </p>
      )}
    </div>
  );
}

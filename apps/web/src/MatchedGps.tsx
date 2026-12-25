import { useEffect, useRef, useState } from "react";

/** Foreground device readiness only. Never retain or upload the returned coordinates. */
export default function MatchedGps() {
  const [state, setState] = useState<"idle" | "checking" | "ready" | "lost">(
    "idle",
  );
  const watch = useRef<number | null>(null),
    generation = useRef(0);
  function stop() {
    ++generation.current;
    if (watch.current !== null)
      navigator.geolocation?.clearWatch(watch.current);
    watch.current = null;
  }
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) {
        stop();
        setState("idle");
      }
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      stop();
    };
  }, []);
  function start() {
    stop();
    if (!window.isSecureContext || !navigator.geolocation?.watchPosition) {
      setState("lost");
      return;
    }
    setState("checking");
    const current = generation.current;
    watch.current = navigator.geolocation.watchPosition(
      () => {
        if (current === generation.current) setState("ready");
      },
      () => {
        if (current === generation.current) setState("lost");
      },
      { enableHighAccuracy: false, maximumAge: 0, timeout: 15000 },
    );
  }
  return (
    <div className="matched-location" data-state={state}>
      <strong>จับคู่แล้ว · เปิด GPS ไว้ระหว่างเดินทาง</strong>
      {state === "ready" ? (
        <p role="status">GPS พร้อมใช้งานบนเครื่องนี้</p>
      ) : state === "checking" ? (
        <p role="status">กำลังตรวจ GPS…</p>
      ) : state === "lost" ? (
        <p role="alert">
          GPS ไม่พร้อม · ตรวจสิทธิ์ตำแหน่งและสัญญาณ แล้วลองอีกครั้ง
        </p>
      ) : (
        <p>เปิด GPS เพื่อให้ตรวจสถานะตำแหน่งของอุปกรณ์ระหว่างใช้หน้านี้</p>
      )}
      {state === "ready" || state === "checking" ? (
        <button
          type="button"
          className="secondary"
          onClick={() => {
            stop();
            setState("idle");
          }}
        >
          หยุดตรวจ GPS
        </button>
      ) : (
        <button type="button" className="secondary" onClick={start}>
          {state === "lost"
            ? "ลองเปิด GPS อีกครั้ง"
            : "เปิด GPS ระหว่างเดินทาง"}
        </button>
      )}
      <p className="field-help">
        ตรวจเฉพาะเมื่อหน้านี้เปิดอยู่ ไม่บันทึกหรือส่งพิกัดสดให้คู่เดินทาง
      </p>
    </div>
  );
}

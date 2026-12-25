import WantedPanel from "./WantedPanel";
import TravelActivity from "./TravelActivity";
import LocationAccess, { LocationReadyBanner } from "./LocationAccess";
import HomeDashboard from "./HomeDashboard";
import HomeServices, { RideKoDaiDemo } from "./HomeServices";
import UserHeader from "./UserHeader";
import RideRequestsPanel from "./RideRequestsPanel";
import { lazy, Suspense, useCallback } from "react";
import { useEffect, useRef, useState } from "react";
import {
  readySchema,
  tripSearchSchema,
  type AuthState,
  type TripSearch,
} from "@coago/contracts";
import TripsPanel from "./TripsPanel";
import SearchTrips from "./SearchTrips";
const MemberAccount = lazy(() => import("./MemberAccount"));
const AdminPage = lazy(() => import("./AdminPage"));
import { siteSettingsSchema, type SiteSettings } from "@coago/contracts";
const legacyPaimaiAnchors = new Set([
  "#find-trips",
  "#my-journeys",
  "#wanted-board",
  "#trips-title",
  "#my-account",
  "#location-settings",
  "#closed-title",
]);

function LegacyPaimaiLink() {
  useEffect(() => {
    window.location.replace(`/paimai${location.search}${location.hash}`);
  }, []);
  return (
    <main>
      <p role="status">กำลังเปิด Paimai…</p>
    </main>
  );
}

export default function App() {
  if (window.location.pathname === "/") {
    if (
      legacyPaimaiAnchors.has(location.hash) ||
      new URLSearchParams(location.search).get("auth") === "failed"
    ) {
      return <LegacyPaimaiLink />;
    }
    return (
      <main className="coago-home">
        <header className="hero">
          <h1>COAGO</h1>
          <p className="intro">ไปด้วยกัน</p>
        </header>
        <HomeServices />
      </main>
    );
  }
  if (/^\/ridekodai\/?$/.test(window.location.pathname))
    return <RideKoDaiDemo />;
  if (window.location.pathname === "/account")
    return (
      <Suspense fallback={<main>กำลังโหลดข้อมูลสมาชิก…</main>}>
        <MemberAccount />
      </Suspense>
    );
  if (
    window.location.pathname === "/root" ||
    window.location.pathname.startsWith("/root/") ||
    window.location.pathname === "/admin" ||
    window.location.pathname.startsWith("/admin/")
  ) {
    return (
      <Suspense
        fallback={
          <main>
            <p role="status">กำลังโหลดหน้าผู้ดูแล…</p>
          </main>
        }
      >
        <AdminPage />
      </Suspense>
    );
  }
  return (
    <LocationAccess
      required={
        import.meta.env.VITE_APP_MODE === "production" ||
        import.meta.env.VITE_LOCATION_REQUIRED === "true"
      }
    >
      <UserPage />
    </LocationAccess>
  );
}
function UserPage() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const change = () => setHash(location.hash);
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const view =
    /^\/paimai\/announcements\/?$/.test(location.pathname) ||
    hash === "#wanted-board"
      ? "announcements"
      : /^\/paimai\/post\/?$/.test(location.pathname) || hash === "#trips-title"
        ? "post"
        : "search";
  const production = import.meta.env.VITE_APP_MODE === "production";
  const adminEnabled =
    production || import.meta.env.VITE_ADMIN_ENABLED === "true";
  const [site, setSite] = useState<SiteSettings | null>(
    adminEnabled
      ? null
      : { serviceOpen: true, registrationsOpen: true, version: 1 },
  );
  useEffect(() => {
    if (!adminEnabled) return;
    const control = new AbortController();
    fetch("/api/site", {
      signal: AbortSignal.any([control.signal, AbortSignal.timeout(8000)]),
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const value = siteSettingsSchema.parse(await response.json());
        if (!control.signal.aborted) setSite(value);
      })
      .catch(() => {
        if (!control.signal.aborted) setSite(null);
      });
    return () => control.abort();
  }, [adminEnabled]);
  const [wantedSearch] = useState<
    { input: TripSearch; revision: number } | undefined
  >(() => {
    const query = new URLSearchParams(location.search);
    const parsed = tripSearchSchema.safeParse({
      originProvince: query.get("originProvince"),
      destinationProvince: query.get("destinationProvince"),
      date: query.get("date"),
    });
    return parsed.success ? { input: parsed.data, revision: 1 } : undefined;
  });
  const [selection, setSelection] = useState<{
    id: string;
    revision: number;
  }>();
  const [requestRevision, setRequestRevision] = useState(0);
  const requestsChanged = useCallback(
    () => setRequestRevision((value) => value + 1),
    [],
  );
  const [account, setAccount] = useState<AuthState | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(
    "idle",
  );
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function check() {
    if (controller.current) return;
    const request = new AbortController();
    controller.current = request;
    const timer = setTimeout(() => request.abort(), 8000);
    setStatus("loading");
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL ?? ""}/health/ready`,
        { signal: request.signal },
      );
      const data = readySchema.parse(await response.json());
      if (!response.ok || data.status !== "ready")
        throw new Error("unavailable");
      setStatus("ready");
    } catch {
      if (controller.current === request) setStatus("error");
    } finally {
      clearTimeout(timer);
      if (controller.current === request) controller.current = null;
    }
  }
  return (
    <main className="user-home">
      {import.meta.env.VITE_APP_MODE === "staging" && (
        <section className="location-prerequisite" role="note">
          <div>
            <strong>PAIMAI รุ่นทดสอบ · TEST ONLY</strong>
            <p>
              ใช้ข้อมูลและราคาสมมติเท่านั้น ไม่ใช่การจองหรือเดินทางจริง
              ห้ามส่งเอกสารหรือภาพใบหน้าจริง
            </p>
          </div>
        </section>
      )}
      <UserHeader
        account={account}
        onAccountChange={setAccount}
        serviceOpen={site?.serviceOpen ?? false}
        registrationsOpen={site?.registrationsOpen ?? false}
        memberStatus={adminEnabled}
      >
        <section className="system" aria-labelledby="system-title">
          <div>
            <p className="eyebrow">เริ่มต้นไปด้วยกัน</p>
            <h2 id="system-title">
              {production ? "สถานะระบบ COAGO" : "เรากำลังเตรียม COAGO ให้พร้อม"}
            </h2>
            <p>
              {production
                ? "ประกาศเที่ยวและจัดการคำขอร่วมเดินทาง"
                : "ทดสอบส่งคำขอ ตอบรับ และยกเลิกที่นั่ง"}
            </p>
          </div>
          <div className="check">
            <button onClick={check} disabled={status === "loading"}>
              {status === "loading"
                ? "กำลังตรวจสอบ…"
                : status === "error"
                  ? "ลองอีกครั้ง"
                  : "ตรวจสถานะระบบ"}
            </button>
            <p role="status" aria-live="polite">
              {
                {
                  idle: "กดเพื่อตรวจความพร้อมของระบบ",
                  loading: "กำลังเชื่อมต่อระบบ",
                  ready: production
                    ? "เชื่อมต่อระบบสำเร็จ"
                    : "ระบบพร้อมสำหรับการพัฒนาต่อ",
                  error: "ระบบยังไม่พร้อม กรุณาลองอีกครั้ง",
                }[status]
              }
            </p>
          </div>
        </section>
      </UserHeader>
      {(production || import.meta.env.VITE_LOCATION_REQUIRED === "true") && (
        <LocationReadyBanner />
      )}
      {view === "search" ? (
        <>
          <HomeDashboard account={account} site={site}>
            <div id="find-trips" />
            {site?.serviceOpen ? (
              <SearchTrips
                account={account}
                onRequestChange={requestsChanged}
                revision={requestRevision}
                selection={selection}
                wantedSearch={wantedSearch}
              />
            ) : (
              <section className="site-closed" aria-labelledby="closed-title">
                <p className="eyebrow">COAGO</p>
                <h2 id="closed-title">กำลังเตรียมเปิดบริการ</h2>
                <p>ขณะนี้ยังไม่เปิดให้ประกาศเที่ยวหรือส่งคำขอ</p>
              </section>
            )}
          </HomeDashboard>
          <TravelActivity
            enabled={site?.serviceOpen ?? false}
            revision={requestRevision}
            onTripSelect={(id) =>
              setSelection((previous) => ({
                id,
                revision: (previous?.revision ?? 0) + 1,
              }))
            }
          />
          <div id="my-journeys" />
          {site?.serviceOpen && account?.user && (
            <RideRequestsPanel
              account={account}
              revision={requestRevision}
              onChange={requestsChanged}
            />
          )}
        </>
      ) : (
        <>
          <section className="paimai-view-heading">
            <a className="paimai-return" href="/paimai#find-trips">
              <span aria-hidden="true">← </span>กลับไปหารถ
            </a>
            {view === "post" && (
              <a className="paimai-return" href="/paimai#my-journeys">
                ดูคำขอร่วมเดินทาง
              </a>
            )}
            <p className="eyebrow">Paimai · ไปด้วยสิ</p>
            <h1>{view === "post" ? "แชร์ที่นั่งรถ" : "กระดานประกาศ"}</h1>
            <p>
              {view === "post"
                ? "ลงข้อมูลเที่ยวของคุณ ให้คนที่ไปทางเดียวกันเลือกได้"
                : "บอกเส้นทางที่อยากเดินทาง แยกจากรายการเที่ยวที่พร้อมให้เลือก"}
            </p>
          </section>
          {!site?.serviceOpen ? (
            <section className="site-closed">
              <h2 id="closed-title">กำลังเตรียมเปิดบริการ</h2>
            </section>
          ) : view === "announcements" ? (
            <WantedPanel
              key={account?.user?.id ?? "anonymous"}
              account={account}
              onChange={requestsChanged}
              onSearch={(input) => {
                window.location.assign(
                  "/paimai?" +
                    new URLSearchParams(input).toString() +
                    "#find-trips",
                );
              }}
            />
          ) : account?.user ? (
            <TripsPanel account={account} revision={requestRevision} />
          ) : (
            <section className="form-card">
              <p>กรุณาเข้าสู่ระบบก่อนแชร์ที่นั่งรถ</p>
              <a href="#my-account">เข้าสู่ระบบ / สมัครสมาชิก</a>
            </section>
          )}
        </>
      )}
      <footer>COAGO · ทุกที่นั่งว่าง อาจเป็นการเดินทางของใครอีกคน</footer>
    </main>
  );
}

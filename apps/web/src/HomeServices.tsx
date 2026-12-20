import "./home-services.css";

export default function HomeServices() {
  return (
    <section className="services-hub" aria-labelledby="services-hub-title">
      <h2 id="services-hub-title">วันนี้ให้ช่วยอะไร?</h2>
      <div className="services-hub__choices">
        <section className="services-hub__card services-hub__card--rides">
          <div>
            <span className="services-hub__wordmark">Paimai · ไปด้วยสิ</span>
            <h3>หารถร่วมทาง</h3>
            <p>ค้นหาเที่ยว หรือเสนอที่นั่ง</p>
            <a className="services-hub__button" href="/paimai">
              เข้า Paimai
            </a>
          </div>
          <svg viewBox="0 0 170 120" aria-hidden="true"><path fill="#b7c9e4" d="M0 100Q42 23 92 72q34-57 78-26v74H0z"/><path fill="#2d4b72" d="M100 74l70 12v34H18z"/><path stroke="#dbe7f6" strokeWidth="3" d="m84 104 16-5m18-6 16-5"/><path fill="#52759d" stroke="#193251" strokeWidth="3" d="M28 83v-9q0-9 12-13l15-22q3-5 12-5h43q9 0 14 6l16 21q12 4 12 13v18H28z"/><path fill="#edf1f7" d="m50 61 12-19h23v19zm41-19h20q5 0 8 5l11 14H91z"/><path stroke="#101a2f" strokeWidth="7" strokeLinecap="round" d="M41 79h12m76 0h13"/><circle cx="55" cy="91" r="12" fill="#101a2f"/><circle cx="129" cy="91" r="12" fill="#101a2f"/><circle cx="55" cy="91" r="5" fill="#b7c9e4"/><circle cx="129" cy="91" r="5" fill="#b7c9e4"/></svg>
        </section>
        <section className="services-hub__card services-hub__card--food">
          <div>
            <h3>กินไรดี?</h3>
            <span className="services-hub__wordmark">RideKoDai</span>
            <p>สั่งอาหาร / ฝากซื้อจากไรเดอร์</p>
            <a className="services-hub__button" href="/ridekodai">ดูหน้าร้านตัวอย่าง</a>
          </div>
          <svg viewBox="0 0 170 120" aria-hidden="true"><ellipse cx="98" cy="110" rx="66" ry="7" fill="#bac7d9"/><path fill="#cbd6e4" d="M118 49h48v55h-48z"/><path fill="#a5b5cc" d="M118 45h48l4 14h-58z"/><path fill="#e7edf5" d="M129 64h16v17h-16zm23 0h10v17h-10z"/><circle cx="57" cy="100" r="13" fill="#090f1c" stroke="#566481" strokeWidth="5"/><circle cx="137" cy="100" r="13" fill="#090f1c" stroke="#566481" strokeWidth="5"/><path fill="#213b5d" stroke="#14223a" strokeWidth="2" d="M37 99q4-21 24-22h20l12 19h16l8-32h11l10 18q15 2 17 16h-26l-10 6H72L58 93H41z"/><path fill="#17253d" d="M55 73h40v7H55z"/><path fill="#d8e3f0" stroke="#7490ae" strokeWidth="2" d="M37 51h34l4 25H33z"/><path d="M44 52v-5q0-9 10-9t10 9v5" fill="none" stroke="#233f61" strokeWidth="3"/><path d="M50 58v11m-4-11v4h8v-4m8 0v11" fill="none" stroke="#233f61" strokeWidth="2" strokeLinecap="round"/><path stroke="#273957" strokeWidth="11" fill="none" strokeLinecap="round" d="m91 69 17 12-5 12"/><path fill="#304e71" d="M89 46q15-4 20 9l-4 16H80l2-18z"/><path d="m97 54 8 10 13-1" stroke="#527095" strokeWidth="8" strokeLinecap="round" fill="none"/><circle cx="96" cy="33" r="14" fill="#f6bf9a"/><path fill="#1d3555" d="M77 36q-4-20 17-23 16-2 22 15h-12q-8 0-12 7l-3 7h-7z"/><path d="m106 35 1 1m-4 6q4 2 6-1" stroke="#42262a" strokeWidth="2" fill="none" strokeLinecap="round"/><circle cx="129" cy="70" r="5" fill="#f4f7fc"/><path d="m14 67 10 1m-6-10 8 4" stroke="#7893b3" strokeWidth="3" strokeLinecap="round"/></svg>
        </section>
      </div>
    </section>
  );
}

export function RideKoDaiDemo() {
  return (
    <main className="services-hub services-hub__demo">
      <a className="services-hub__button" href="/">กลับหน้าแรก Coago</a>
      <h1>กินไรดี?</h1>
      <p className="services-hub__wordmark">RideKoDai</p>
      <p>หน้าร้านตัวอย่างในปาย • ข้อมูลสมมติ ยังไม่รับคำสั่งซื้อ</p>
      <section className="services-hub__card services-hub__card--food">
        <div>
          <h2>ข้าวไข่ข้น</h2>
          <dl>
            <dt>ราคาอาหาร</dt><dd>60 บาท</dd>
            <dt>ค่าส่ง</dt><dd>20 บาท</dd>
            <dt>รวมตัวอย่าง</dt><dd>80 บาท</dd>
          </dl>
        </div>
      </section>
    </main>
  );
}

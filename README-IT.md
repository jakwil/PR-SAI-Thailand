# เอกสารประกอบการตรวจสอบความปลอดภัย (IT Security Review)
## โครงการ PR - SAI Thailand (สำนักประชาสัมพันธ์และสื่อสารองค์กร สำนักงานการตรวจเงินแผ่นดิน)

เอกสารนี้จัดทำขึ้นสำหรับฝ่ายเทคโนโลยีสารสนเทศ (IT) เพื่อใช้ตรวจสอบโครงสร้างโค้ด การตั้งค่าความปลอดภัย สิทธิ์การเข้าถึงฐานข้อมูล และขั้นตอนการ Build ของระบบ **PR - SAI Thailand** ทั้งฝั่งเว็บสาธารณะและเว็บผู้ดูแลระบบ (อยู่ในโปรเจกต์เดียวกันแบบ Dual-Target Build)

---

## 1. URL ของระบบทั้งสองเว็บ

| ระบบ | URL ใช้งานจริง (Production) | โฟลเดอร์ผลลัพธ์ Build | หมายเหตุ |
| :--- | :--- | :--- | :--- |
| **เว็บสาธารณะ (Public Site)** | `https://pr-sai-thailand.pages.dev` | `dist-public/` | เปิดให้ประชาชนทั่วไปเข้าชม (อ่านข้อมูลเท่านั้น) |
| **เว็บผู้ดูแลระบบ (Admin Console / PWA)** | `https://pr-sai-admin.pages.dev` | `dist-admin/` | แยกโดเมนสำหรับผู้ดูแลระบบ ป้องกันการทำดัชนี (`noindex, nofollow`) และห้ามฝังใน iframe |

> หมายเหตุ: สามารถกำหนด URL เว็บสาธารณะที่ลิงก์กลับจากหน้า Admin ผ่านตัวแปรสภาพแวดล้อม `VITE_PUBLIC_SITE_URL` ได้ (ค่าเริ่มต้นคือ `https://pr-sai-thailand.pages.dev`)

---

## 2. สถาปัตยกรรมและเทคโนโลยีที่ใช้

- **Frontend Framework:** React 19, TypeScript, Vite 8, Tailwind CSS 4
- **Admin PWA:** `vite-plugin-pwa` (Workbox แบบปิด `navigateFallback` เพื่อไม่ให้ทับหน้า `404.html`)
- **Hosting & Edge Functions:** Cloudflare Pages และ Cloudflare Pages Functions (`functions/api/*`)
- **Database & Authentication:**
  - Firebase Authentication (เปิดใช้งานเฉพาะ Google Sign-In)
  - Cloud Firestore (ฐานข้อมูลรหัส `ai-studio-prsaithailand-3c02780f-006b-41b2-8cc3-3a598c8f5224`)
  - ไฟล์คอนฟิกฝั่งเว็บอยู่ที่ `firebase-applet-config.json` (เป็น public client config มาตรฐานของ Firebase Web SDK ไม่มี private key หรือ service account)
- **AI Features (ฝั่งเซิร์ฟเวอร์เท่านั้น):** Google Gemini API (`@google/genai` และ REST endpoint บน Cloudflare Functions) สำหรับผู้ช่วย AI แชตบอต, เสียงอ่าน (TTS) และช่วยสร้างภาพปกข่าวในหน้า Admin โดยเรียกผ่าน API route ฝั่งเซิร์ฟเวอร์ (`/api/chat`, `/api/tts`, `/api/ai/generate-cover`)
- **Local Development / Optional Node Server:** Express.js (`server.ts`) สำหรับการพัฒนาและทดสอบภายในเครื่อง (รันบนพอร์ต `3000`)

---

## 3. วิธีติดตั้งและ Build ระบบ

### ข้อกำหนดเบื้องต้น
- Node.js 20 ขึ้นไป หรือ Bun 1.x (โปรเจกต์นี้ใช้ `bun.lock` เป็น lock file หลัก)

### ขั้นตอนการติดตั้งแพ็กเกจ
```bash
# กรณีใช้ Bun (แนะนำให้ตรงกับ bun.lock)
bun install

# หรือกรณีใช้ npm
npm install
```

### คำสั่ง Build และตรวจสอบโค้ด
```bash
# ตรวจสอบชนิดข้อมูล TypeScript (Typecheck)
npm run lint

# Build ทั้งเว็บสาธารณะและเว็บ Admin พร้อมกัน
npm run build

# หรือแยก Build ทีละเว็บ
npm run build:public   # สร้างผลลัพธ์ลง dist-public/
npm run build:admin    # สร้างผลลัพธ์ลง dist-admin/
```

### คำสั่งรันทดสอบในเครื่อง (Development)
```bash
npm run dev
```
- หน้าเว็บสาธารณะ: `http://localhost:3000/`
- หน้าผู้ดูแลระบบ: `http://localhost:3000/admin/`

### การตั้งค่า Environment Variables บน Production (Cloudflare Pages / Server)
ตั้งค่าผ่านหน้า Settings → Environment Variables ของผู้ให้บริการโฮสติ้งเท่านั้น (ห้ามใส่ไฟล์ `.env` ที่มีค่าจริงลงในซอร์สโค้ด):
- `GEMINI_API_KEY` — คีย์สำหรับเรียกใช้งาน Gemini API ฝั่งเซิร์ฟเวอร์ (แชตบอต, TTS, สร้างภาพปก)
- `APP_URL` — URL หลักของเว็บไซต์ (เช่น `https://pr-sai-thailand.pages.dev`)
- `FIREBASE_PROJECT_ID` — รหัสโปรเจกต์ Firebase สำหรับตรวจลายเซ็น ID Token บน `server.ts` (ถ้าใช้งาน Express server)
- `ALLOWED_ADMIN_EMAILS` — รายชื่อบัญชีผู้ดูแลแบบคั่นด้วยจุลภาค สำหรับตรวจสิทธิ์ฝั่งเซิร์ฟเวอร์บน `server.ts` (ถ้าใช้งาน Express server)

---

## 4. โครงสร้างไฟล์สำคัญของโปรเจกต์

```text
.
├── index.html                    # Entry point เว็บสาธารณะ
├── admin.html                    # Entry point เว็บผู้ดูแลระบบ (Admin Console)
├── vite.config.ts                # ตั้งค่า Dual-Target Build (public -> dist-public, admin -> dist-admin)
├── package.json                  # รายการแพ็กเกจและสคริปต์ build/lint
├── bun.lock                      # Lock file สำหรับล็อกเวอร์ชัน dependencies
├── tsconfig.json                 # ตั้งค่า TypeScript
├── firestore.rules               # กฎความปลอดภัย Cloud Firestore ฉบับใช้งานจริง
├── firebase-blueprint.json       # โครงสร้าง schema ข้อมูลใน Firestore
├── firebase-applet-config.json   # Firebase Web SDK public config (ไม่ใช่ secret)
├── .env.example                  # ตัวอย่างชื่อตัวแปรสภาพแวดล้อม (ไม่มีค่าจริง)
├── server.ts                     # Express server สำหรับโหมดพัฒนา / self-host
├── vercel.json                   # คอนฟิก Security Headers กรณี deploy บน Vercel
├── README-IT.md                  # เอกสารฉบับนี้
│
├── public/                       # Static assets ของเว็บสาธารณะ (คัดลอกลง dist-public/)
│   ├── _headers                  # Cloudflare Pages Security Headers เว็บสาธารณะ
│   ├── 404.html                  # หน้า 404 สำหรับเว็บสาธารณะ (ปิด SPA fallback)
│   ├── robots.txt                # กฎการเก็บข้อมูล Search Engine เว็บสาธารณะ
│   ├── theme-init.js             # สคริปต์เริ่มต้นธีมแบบไฟล์แยก (รองรับ CSP เข้มงวด)
│   └── assets/images/            # ไฟล์ภาพประกอบเว็บไซต์
│
├── admin-pwa/                    # Static assets ของเว็บ Admin (คัดลอกลง dist-admin/)
│   ├── _headers                  # Cloudflare Pages Security Headers เว็บ Admin
│   ├── 404.html                  # หน้า 404 สำหรับเว็บ Admin (ปิด SPA fallback)
│   ├── robots.txt                # บล็อก Search Engine ทั้งหมด (Disallow: /)
│   ├── theme-init.js             # สคริปต์เริ่มต้นธีมแบบไฟล์แยก (รองรับ CSP เข้มงวด)
│   ├── manifest.webmanifest      # Web App Manifest ของ Admin PWA
│   └── pwa-*.png / icon.svg      # ไอคอนของ Admin PWA
│
├── functions/                    # Cloudflare Pages Functions (Server-side API)
│   ├── _shared.ts                # ยูทิลิตี้ร่วมและตัวเรียก Gemini API (ไม่มี CORS *)
│   └── api/
│       ├── chat.ts               # AI Chatbot API
│       ├── tts.ts                # Text-to-Speech API
│       ├── health.ts             # Health check endpoint
│       ├── data.ts               # API ข้อมูล
│       ├── upload-cover.ts       # อัปโหลดภาพปก
│       └── ai/generate-cover.ts  # สร้างภาพปกข่าวด้วย AI
│
├── src/                          # ซอร์สโค้ดหลัก (ใช้ร่วมกันและแยก entry point)
│   ├── main.tsx / App.tsx        # โค้ดหลักเว็บสาธารณะ
│   ├── admin-main.tsx / AdminApp.tsx  # โค้ดหลักเว็บผู้ดูแลระบบ
│   ├── firebase.ts               # การเชื่อมต่อ Firebase, Auth และ Firestore helpers
│   ├── components/               # คอมโพเนนต์ UI ทั้งหมด (รวม AdminAuthModal, AdminPanel, ShareModal)
│   ├── data/                     # ข้อมูลโครงสร้างองค์กรและข้อมูลอ้างอิง
│   ├── types/                    # TypeScript interfaces
│   └── utils/                    # ฟังก์ชันช่วยงาน (analytics, audioEffects)
│
├── dist-public/                  # ผลลัพธ์ Build ล่าสุดของเว็บสาธารณะ
└── dist-admin/                   # ผลลัพธ์ Build ล่าสุดของเว็บผู้ดูแลระบบ
```

---

## 5. วิธีกำหนดและจัดการสิทธิ์ผู้ดูแลระบบ (Admin Access Control)

ระบบใช้ **Firebase Authentication (Google Sign-In)** ร่วมกับ **Firestore Security Rules** เป็นจุดตัดสินสิทธิ์หลัก:

1. **ฝั่งเบราว์เซอร์ (Admin Console):**
   - หน้าเข้าสู่ระบบ (`src/components/AdminAuthModal.tsx`) มีเฉพาะปุ่ม **"เข้าสู่ระบบด้วย Google"** ไม่มีระบบ Passcode ไม่มีแฮชรหัสผ่าน และไม่มีการฝังรายชื่อบัญชีผู้ดูแลไว้ในโค้ด JavaScript ฝั่งไคลเอนต์หรือข้อความแสดงข้อผิดพลาด
   - หลังจากเข้าสู่ระบบด้วย Google สำเร็จ แอปจะตรวจสอบว่าบัญชีผ่านการยืนยันตัวตนแล้ว (`emailVerified === true`) และเรียกตรวจสอบสิทธิ์กับ Firestore ที่เอกสาร `settings/adminAccess` (`verifyCurrentAdminAccess()` ใน `src/firebase.ts`)
   - หาก Firestore ปฏิเสธสิทธิ์ (`permission-denied`) ระบบจะสั่งออกจากระบบ (`signOut`) ทันทีและแจ้งข้อความทั่วไปโดยไม่เปิดเผยรายชื่อบัญชีผู้ดูแล

2. **ฝั่งฐานข้อมูล (`firestore.rules`):**
   - สิทธิ์ผู้ดูแลถูกกำหนดและบังคับใช้ในฟังก์ชัน `isAdmin()` ภายในไฟล์ `firestore.rules` โดยต้องผ่านเงื่อนไขทั้ง 3 ข้อพร้อมกัน:
     1. เข้าสู่ระบบแล้ว (`request.auth != null`)
     2. บัญชีผ่านการยืนยันแล้ว (`request.auth.token.email_verified == true`)
     3. บัญชีอยู่ในรายการผู้ดูแลที่อนุญาตภายใน `firestore.rules`
   - **การเพิ่มหรือถอดถอนผู้ดูแลระบบ:** แก้ไขรายชื่อบัญชีในฟังก์ชัน `isAdmin()` ใน `firestore.rules` แล้ว Deploy กฎขึ้น Firebase ใหม่ (และอัปเดตตัวแปรสภาพแวดล้อม `ALLOWED_ADMIN_EMAILS` หากใช้งาน `server.ts`)
   - แนะนำให้เปิดใช้งานการยืนยันตัวตนแบบสองขั้นตอน (2FA/MFA) บนบัญชีผู้ดูแลทุกบัญชี รวมถึงบัญชี Firebase และ Cloudflare

---

## 6. มาตรการความปลอดภัยที่ดำเนินการไว้แล้ว

### 6.1 ความปลอดภัยของฐานข้อมูล (`firestore.rules`)
- **Global Default Deny:** ปฏิเสธการอ่านและเขียนทุก path เป็นค่าเริ่มต้น (`match /{document=**} { allow read, write: if false; }`)
- **ห้ามบุคคลทั่วไปเขียนข้อมูลทุก Collection:**
  - `heroStories`, `knowledgeBase`, `publishedWorks`, `viralClips`, `incidentTimeline` — เปิดให้อ่านสาธารณะ (`allow read: if true`) แต่การสร้าง แก้ไข และลบต้องผ่าน `isAdmin()` และผ่านฟังก์ชันตรวจสอบโครงสร้างข้อมูล (schema, ชนิดข้อมูล, ความยาวสูงสุด, และความปลอดภัยของ URL)
  - `settings` — เปิดให้อ่านเฉพาะเอกสารคอนฟิกสาธารณะที่ระบุชื่อไว้ ส่วน `adminAccess` ให้อ่านได้เฉพาะ `isAdmin()` และการเขียนทุกเอกสารต้องผ่าน `isAdmin()` พร้อมตรวจ schema
  - `visitorLogs` — ปิดการเขียนจากเบราว์เซอร์ทั้งหมด (`allow create, update: if false;`)
  - `newsSubscribers` และ `newsBroadcasts` — ล็อกปิดสิทธิ์การอ่านและเขียนทั้งหมด (`allow read, write: if false;`) หลังจากถอดระบบติดตามข่าวและส่งอีเมลออก
- **ป้องกันลิงก์อันตราย:** ฟังก์ชัน `isSafeUrl()` และ `isSafeImageUrl()` ใน Rules ปฏิเสธ URL scheme ที่ไม่อนุญาต เช่น `javascript:`

### 6.2 Security Headers (`public/_headers` และ `admin-pwa/_headers`)
- **Content-Security-Policy (โหมดบังคับใช้จริง):**
  - ตัด `'unsafe-inline'` และ `'unsafe-eval'` ออกจาก `script-src` โดยแยกสคริปต์เริ่มต้นธีมออกไปเป็นไฟล์ `theme-init.js`
  - กำหนด `object-src 'none'` และ `base-uri 'self'`
- **ป้องกันการฝังเว็บ (Clickjacking Protection):**
  - เว็บสาธารณะ (`public/_headers`): กำหนด `frame-ancestors 'self' https://audit.go.th https://*.audit.go.th`
  - เว็บ Admin (`admin-pwa/_headers`): กำหนด `frame-ancestors 'none'` ร่วมกับ `X-Frame-Options: DENY`
- **ยกเลิก CORS แบบเปิดกว้าง:** ใส่ `! Access-Control-Allow-Origin` ใน `_headers` และไม่ส่ง `Access-Control-Allow-Origin: *` ใน Cloudflare Functions
- **Header มาตรฐานเพิ่มเติม:**
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`
  - `X-Robots-Tag: noindex, nofollow` (เฉพาะเว็บ Admin)

### 6.3 การจัดการเส้นทาง การทำดัชนี และการลดพื้นผิวการโจมตี
- **HTTP 404 จริงสำหรับเส้นทางที่ไม่มีอยู่:** เพิ่ม `404.html` ทั้งฝั่งเว็บสาธารณะและเว็บ Admin พร้อมปิด SPA catch-all fallback (ระบบใช้การนำทางด้วย `#hash` ไม่พึ่ง SPA path fallback)
- **`robots.txt`:** ฝั่งสาธารณะบล็อก `/api/` และ `/admin` ส่วนฝั่ง Admin ตั้ง `Disallow: /` ทั้งหมด
- **ปิด Source Map ใน Production:** ตั้งค่า `sourcemap: false` ใน `vite.config.ts`
- **ถอดฟีเจอร์และ Endpoint ที่ไม่จำเป็นออก:** ลบ `/api/audio-proxy`, `/api/audio-check` และระบบติดตามข่าว/ส่งอีเมล (SMTP/Broadcast) ออกทั้งหมด เหลือเฉพาะระบบแชร์ลิงก์
- **ปกป้อง API ฝั่งเซิร์ฟเวอร์:** คีย์ `GEMINI_API_KEY` ถูกเก็บไว้ฝั่งเซิร์ฟเวอร์เท่านั้น ไม่ส่งออกไปฝั่งเบราว์เซอร์ และใน `server.ts` มี Rate Limiting, ตรวจสอบ Firebase ID Token (RS256) สำหรับ route ผู้ดูแล และการจำกัดนามสกุล/ขนาด/เส้นทางไฟล์เมื่ออัปโหลดภาพปก

# Macross Asset – เว็บไซต์ + Admin + Dashboard

เว็บไซต์ภาษาอังกฤษสำหรับลูกค้าต่างชาติ (เช่า/ซื้อคอนโดใกล้ BTS อโศก–อ่อนนุช และ MRT สุขุมวิท–ศูนย์วัฒนธรรม) พร้อมหลังบ้านภาษาไทยสำหรับจัดการลิสติ้ง ลีด และดูสถิติ

ทำงานบน **Cloudflare Workers + D1 (ฐานข้อมูล) + R2 (เก็บรูป)** ซึ่งเข้ากับโดเมน macrossasset.com ที่ใช้ DNS ของ Cloudflare อยู่แล้ว ปริมาณการใช้งานระดับเริ่มต้นอยู่ในแพ็กเกจฟรีของ Cloudflare

---

## สิ่งที่มีในโปรเจกต์

### หน้าเว็บ (ภาษาอังกฤษ)
| URL | หน้าที่ |
|---|---|
| `/` | หน้าแรก: แผนที่สาย BTS/MRT ให้กดเลือกสถานี (จุดเด่นของดีไซน์), ค้นหาด่วน, ห้องแนะนำ, ขั้นตอนการทำงาน, ย่าน, FAQ |
| `/condos?deal=rent` / `?deal=sale` | ค้นหาพร้อมตัวกรอง สถานี ห้องนอน งบ เวลาเดินถึงสถานี สัตว์เลี้ยง คีย์เวิร์ด |
| `/condo/ma001-...` | หน้าห้อง: แกลเลอรี ราคา ข้อมูลห้อง แผนที่ ปุ่ม WhatsApp/LINE ที่แนบรหัสห้องให้อัตโนมัติ ฟอร์มนัดชม ห้องใกล้เคียง |
| `/area/<สถานี>` | หน้าย่าน 10 สถานี (หน้าหลักของ Local SEO) มีช่วงราคาจริงจากลิสติ้ง + FAQ ของย่าน |
| `/areas`, `/faq`, `/about`, `/contact`, `/privacy` | หน้าเสริม |
| `/list-your-condo` | หน้าสำหรับเจ้าของห้อง ฝากเช่า/ขาย (ได้ลิสติ้งเพิ่ม) |

ปุ่ม WhatsApp / LINE / โทร ลอยอยู่ทุกหน้า (มือถือเป็นแถบล่าง)

**ฟีเจอร์เพิ่มเติม (v2)**
- ใช้แบรนด์จริงของ Macross Asset: โลโก้ทอง สีกรมท่า–ทอง ฟอนต์ Playfair Display, favicon และรูปแชร์ `og-cover.jpg`
- **Shortlist**: ลูกค้ากดหัวใจเก็บห้องไว้หลายห้อง แล้วกดส่งรายการ (รหัส + ลิงก์) มาทาง WhatsApp หรือ LINE ได้ในข้อความเดียว
- ปุ่ม LINE ในหน้าห้องเปิดแชต LINE OA พร้อมข้อความที่มีรหัสห้องให้อัตโนมัติ
- ห้องที่ยังไม่มีรูปแสดงเป็นการ์ดข้อมูล (ชื่อโครงการ ขนาด ห้องนอน ชั้น สถานี) แทนรูปเปล่า และมีปุ่ม "Ask for photos & video tour"
- ช่องวันว่าง (Now / Available soon / วันที่) แสดงเป็นป้ายบนการ์ด
- ราคาต่อตารางเมตรคำนวณให้อัตโนมัติในหน้าห้อง
- รูปวิวตึก/วิวเมืองของแต่ละย่าน ครบ 10 สถานี (Wikimedia Commons / Unsplash) พร้อมเครดิตตามเงื่อนไขลิขสิทธิ์ที่ footer · ครั้งแรกที่มีคนเปิด ระบบจะเก็บสำเนารูปไว้ในฐานข้อมูลของเราเอง
- หน้าห้องมีสไลด์รูป: ปุ่มซ้าย/ขวา ปัดบนมือถือ ลากด้วยเมาส์ ปุ่มลูกศรคีย์บอร์ด แถบรูปย่อ และกดดูเต็มจอ
- ลิงก์ Admin อยู่ท้ายสุดของทุกหน้า (footer)
- ส่วนรีวิวลูกค้าในหน้าแรก แก้ได้ใน ตั้งค่า › รีวิวลูกค้า

### หลังบ้าน `/admin` (ภาษาไทย)
- **ภาพรวม (Dashboard)**: ผู้เข้าชม, เปิดดูลิสติ้ง, กดติดต่อ, ลีด, อัตราการติดต่อ (เทียบช่วงก่อนหน้า), กราฟรายวัน, ช่องทางที่ลูกค้าติดต่อ, แหล่งที่มา (Google/Facebook/TikTok/ChatGPT…), สถานีที่คนสนใจ, ลิสติ้งยอดนิยม, สถานะลีด, สต็อกห้อง, ประเทศของผู้เข้าชม และเช็กลิสต์ SEO/Pixel ที่ยังไม่ครบ
- **ลิสติ้ง**: เพิ่ม/แก้/ลบ รหัสรันอัตโนมัติ MA001, MA002… อัปโหลดรูปเข้า R2 หรือวางลิงก์รูป, สถานะ (ว่าง/ติดจอง/ปล่อยเช่าแล้ว/ขายแล้ว/ซ่อน), ข้อมูลเจ้าของห้อง (ไม่แสดงบนเว็บ)
- **นำเข้าจากชีต**: ดาวน์โหลดแท็บ Listing ของชีต “ลิสติ้งเจ้าของ MA…” เป็น .csv แล้วอัปโหลด ระบบเลือกเฉพาะห้องที่เจ้าของ “รับ” นายหน้าและอยู่ใน 10 สถานี สร้างเป็นลิสติ้ง **ร่าง (ซ่อน)** ไม่ขึ้นเว็บจนกว่าคุณจะเปลี่ยนสถานะเป็น “ว่าง” · เบอร์/LINE เจ้าของและหมายเหตุเก็บในช่องข้อมูลเจ้าของ (ไม่แสดงบนเว็บ) · นำเข้าซ้ำได้ รหัสเดิมจะอัปเดตราคา/วันว่างโดยไม่แตะรูปและสถานะ
- **ลีด**: ดูทุกฟอร์มที่เข้ามา เปลี่ยนสถานะ (ใหม่ → ติดต่อแล้ว → นัดชม → ต่อรอง → ปิดดีล/ไม่สำเร็จ) ใส่โน้ต ดาวน์โหลด CSV
- **หน้าย่าน**: แก้ข้อความแต่ละสถานี
- **ตั้งค่า & SEO**: ช่องทางติดต่อ, ที่อยู่ NAP, พิกัด, Google Business Profile, Pixel ID ทุกตัว, Search Console, FAQ

---

## ติดตั้งและขึ้นเว็บจริง (ครั้งแรก)

ต้องมี Node.js 18+ และบัญชี Cloudflare ที่ดูแล macrossasset.com

```bash
npm install
npx wrangler login

# 1) สร้างฐานข้อมูล แล้วนำ database_id ที่ได้ไปใส่ใน wrangler.toml
npx wrangler d1 create macross-asset

# 2) สร้างที่เก็บรูป
npx wrangler r2 bucket create macross-asset-images

# 3) ตั้งรหัสผ่านหลังบ้าน และ secret สำหรับ session (พิมพ์ค่าเองตอนระบบถาม)
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET      # ใส่ข้อความสุ่มยาวๆ 32 ตัวขึ้นไป

# 4) สร้างตาราง + ลิสติ้งตัวอย่าง 4 ห้อง
npm run db:init:remote

# 5) ขึ้นเว็บ
npm run deploy
```

**ผูกโดเมน**: Cloudflare Dashboard → Workers & Pages → macross-asset → Settings → Domains & Routes → Add → Custom domain → `macrossasset.com` (และ `www.macrossasset.com` ระบบจะ redirect www ไปโดเมนหลักให้เอง)
ถ้าตอนนี้ macrossasset.com ชี้ไป GitHub Pages หรือ Cloudflare Pages อยู่ ให้ลบ DNS record / custom domain เดิมก่อน

**ทดสอบในเครื่อง**
```bash
cp .dev.vars.example .dev.vars
npm run db:init:local
npm run dev            # เปิด http://localhost:8787  หลังบ้าน /admin รหัส changeme (จากไฟล์ .dev.vars)
```

### แจ้งเตือนลีดเข้ามือถือ (เลือกได้ ไม่บังคับ)
| ช่องทาง | secret ที่ต้องตั้ง |
|---|---|
| LINE (Messaging API ของ LINE OA) | `LINE_CHANNEL_TOKEN`, `LINE_ADMIN_USER_ID` (User ID ของคุณ ดูได้ใน LINE Developers) |
| Telegram | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` |
| Webhook อื่น (Discord/Slack/Make) | `NOTIFY_WEBHOOK_URL` |

LINE Messaging API มีโควตาข้อความฟรีต่อเดือนตามแพ็กเกจของ LINE OA

---

## SEO / Local SEO / AEO / GEO / Pixel ที่ทำไว้แล้ว

**SEO**
- ทุกหน้า render ฝั่งเซิร์ฟเวอร์ (Google อ่านได้ทันที) มี title/description เฉพาะหน้า, canonical, Open Graph, รูปแชร์ `og.png`
- `/sitemap.xml` อัปเดตอัตโนมัติเมื่อเพิ่มลิสติ้ง, `/robots.txt` กันหน้า admin
- URL อ่านง่าย `/condo/ma012-2-bed-condo-near-bts-ekkamai`, breadcrumb + BreadcrumbList schema
- หน้าค้นหาที่มีตัวกรองย่อยตั้ง `noindex` เพื่อไม่ให้เกิดหน้าซ้ำ

**Local SEO**
- Schema `RealEstateAgent` (ชื่อ ที่อยู่ เบอร์ พิกัด เวลาทำการ areaServed ทุกสถานี sameAs โซเชียล/Google Business Profile)
- NAP ใน footer ทุกหน้า + meta geo
- หน้าย่านแยก 10 สถานี (คีย์เวิร์ดแบบ "condo for rent near BTS Thong Lo") ลิงก์ภายในจาก footer ทุกหน้า

**AEO (ให้ Google ตอบคำถามจากเว็บเรา)**
- FAQPage schema ในหน้าแรก, /faq และทุกหน้าย่าน
- หน้าย่านสร้างคำถาม "How much is a condo for rent near BTS X?" พร้อมช่วงราคาจริงจากลิสติ้งเมื่อมีห้องที่ใส่ราคาตั้งแต่ 2 ห้องขึ้นไป
- ทุกหน้าห้องมีประโยคสรุป 1 บรรทัด (ห้อง ขนาด สถานี ระยะเดิน ราคา) ที่ตอบคำถามได้ทันที

**GEO (ให้ ChatGPT / Perplexity / Claude / Gemini อ้างอิง)**
- `/llms.txt` สรุปธุรกิจ ช่องทางติดต่อ ย่าน ลิสติ้งว่าง และ FAQ ในรูปแบบที่ AI อ่านง่าย
- `/api/listings.json` ข้อมูลลิสติ้งแบบมีโครงสร้าง
- robots.txt อนุญาต GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended
- Schema `RealEstateListing` + `Apartment` + `Offer` ทุกห้อง
- Dashboard แยกแหล่งที่มา chatgpt / perplexity / claude ให้เห็นว่ามีคนมาจาก AI กี่คน

**Pixel & Tracking**
- Meta Pixel, GA4, TikTok Pixel, Google Ads ใส่ ID ในหลังบ้านได้เลย ไม่ต้องแก้โค้ด
- โหลด Pixel หลังผู้ใช้กดยอมรับคุกกี้เท่านั้น (PDPA)
- Event มาตรฐานที่ยิงให้ทุกแพลตฟอร์ม: `ViewContent` (เปิดหน้าห้อง พร้อมรหัสและราคา), `Search`, `Contact` (กด WhatsApp/LINE/โทร), `Lead` (ส่งฟอร์ม) ใช้สร้าง Custom Audience / Retargeting / Conversion ได้
- เก็บ UTM, fbclid, gclid, ttclid ติดไปกับลีด ทำให้รู้ว่าลีดมาจากแคมเปญไหน
- สถิติใน Dashboard เป็นของเราเอง (first-party) ไม่ต้องพึ่ง GA ไม่ใช้คุกกี้ถาวร และกรองบอทออก

---

## สิ่งที่ต้องเติมเอง ([ช่องว่าง])

Dashboard มีเช็กลิสต์ให้อัตโนมัติ สรุปตรงนี้อีกครั้ง:

1. **ลบลิสติ้งตัวอย่าง 4 ห้อง** (ติดป้าย "Sample") แล้วนำเข้าห้องจริงจากชีต · ขออนุญาตเจ้าของ ใส่รูป แล้วเปลี่ยนสถานะเป็น “ว่าง”
2. **FAQ "Do you charge tenants a fee?"** ใส่นโยบายค่าธรรมเนียมจริงใน ตั้งค่า › FAQ
3. **เงื่อนไขค่าธรรมเนียมสำหรับเจ้าของห้อง** (แสดงในหน้า /list-your-condo) แก้ใน ตั้งค่า › ข้อมูลธุรกิจ
4. ที่อยู่ธุรกิจ, รหัสไปรษณีย์, lat/lng, อีเมล, ลิงก์ Google Business Profile
5. Pixel ID ของ Meta / GA4 / TikTok และรหัสยืนยัน Google Search Console
6. ตรวจข้อความบริการในหน้าแรก (ขั้นตอน 4 ข้อ เช่น ช่วยดูสัญญา ใบเสร็จมัดจำ TM30, ดูห้องผ่านวิดีโอคอล) ให้ตรงกับที่ทำจริง

---

## หลังขึ้นเว็บ ทำต่อให้ลีดเริ่มเข้า

1. สมัคร Google Search Console → ใส่รหัสยืนยันในหลังบ้าน → ส่ง `https://macrossasset.com/sitemap.xml`
2. สร้าง/ยืนยัน Google Business Profile ประเภท Real estate agency ใช้ชื่อ ที่อยู่ เบอร์ ให้ตรงกับเว็บทุกตัวอักษร แล้วใส่ลิงก์ในหลังบ้าน
3. ใส่ลิงก์เว็บใน bio ของ Facebook, TikTok, Instagram, LINE OA (ช่วยเรื่อง sameAs และ NAP)
4. ลงลิสติ้งจริงอย่างน้อย 2–3 ห้องต่อสถานีที่ถนัด หน้าย่านจะแสดงช่วงราคาและติด FAQ อัตโนมัติ
5. ทุกโพสต์โซเชียลใส่ลิงก์หน้าห้องพร้อม UTM เช่น `https://macrossasset.com/condo/ma005-...?utm_source=facebook&utm_campaign=thonglo-1bed`
6. เขียนข้อความหน้าย่านเพิ่ม (ห้าง โรงเรียนนานาชาติ โรงพยาบาล เวลาเดินทางไปย่านออฟฟิศ) ยิ่งเฉพาะ ยิ่งได้ผลทั้ง SEO และ AI

---

## โครงสร้างไฟล์

```
src/index.js        เส้นทางหน้าเว็บ, API (/api/lead, /api/t), sitemap, robots, llms.txt
src/views/pages.js  หน้าเว็บทุกหน้า (HTML ฝั่งเซิร์ฟเวอร์)
src/views/layout.js head/SEO meta, header, footer, ปุ่มติดต่อลอย, แบนเนอร์คุกกี้
src/seo.js          JSON-LD schema, sitemap, robots, llms.txt
src/admin.js        หลังบ้านทั้งหมด + dashboard
src/data.js         รายชื่อสถานี, ข้อความย่าน, FAQ และค่าตั้งต้น
src/lib.js          ฟังก์ชันช่วย, ระบบล็อกอิน
public/assets/      CSS, JS, brand/ (โลโก้ favicon แบนเนอร์), og-cover.jpg · รูปย่านอยู่ใน STATIONS (src/data.js) เสิร์ฟผ่าน /station-img/<สถานี>.jpg
src/importer.js     นำเข้าลิสติ้งจาก CSV ของชีต
schema.sql          โครงสร้างฐานข้อมูล · seed.sql ลิสติ้งตัวอย่าง
```

ต้องการเพิ่มสถานี: เพิ่มรายการใน `STATIONS` (`src/data.js`) แผนที่ หน้าย่าน ตัวกรอง footer และ sitemap จะอัปเดตเอง

# นำลิสติ้งจากชีตขึ้นเว็บ

1. ดึงแท็บ Listing ของชีต "ลิสติ้งเจ้าของ MA…" เป็น `rows.json` (list ของ dict หัวตาราง → ค่า)
2. รายการไฟล์รูปในโฟลเดอร์ Listing (`MA_Photos/MAxxx/MAxxx_NN.jpg`) เป็น `photos.json` (ผลของ device_list_dir แบบ recursive)
3. เขียนจุดเด่นภาษาอังกฤษของรหัสใหม่ใน `notes_en.py`
4. `python3 tools/listings/build_items.py rows.json photos.json items.json`
5. คัดลอกรูปไป `public/listings/MAxxx/` แล้ววางข้อมูลสาธารณะ (ไม่มีช่อง owner_*) ไว้ที่ `public/listings/import-YYYY-MM-DD.json` แล้ว push
6. จากหน้า /admin ที่ล็อกอินแล้ว เรียก `POST /admin/api/bulk` ครั้งละ 20 รายการ โดยรวมข้อมูลเจ้าของเข้าไปในเบราว์เซอร์
7. ตรวจ `/api/listings.json` แล้วลบไฟล์ import-*.json ทิ้งใน commit ถัดไป

`/admin/api/bulk`: รหัสใหม่ถูกสร้าง, รหัสเดิมอัปเดตข้อมูลแต่คง slug, featured และรูปที่อัปโหลดผ่านหลังบ้าน (`/img/...`)
`*.json` ในโฟลเดอร์นี้ไม่ถูก commit เพราะมีเบอร์เจ้าของ

# Novel Master — One-Click Book Generation (Sequential Agents)

> **คำสั่งสำหรับ ChatGPT Desktop / Codex**: พัฒนาฟีเจอร์ “สร้างนิยายทั้งเล่ม” ต่อจากโปรเจกต์ Novel Master **ที่มีอยู่แล้ว** ไม่ใช่สร้างเว็บใหม่ และอย่าอ้างว่าทำงานเสร็จจนกว่าจะทดสอบจริง
>
> เอกสารนี้เป็น **implementation brief** ไม่ใช่โค้ดที่ติดตั้งแล้ว โปรดตรวจ repository, UI, data model, backend, auth, API และ workflow ที่มีอยู่ก่อนแก้ไข

## 0) เป้าหมาย

ผู้เขียนพูดคุยและปรับโครงเรื่อง → ผู้เขียนอนุมัติให้บันทึก **Draft outline** ลง Sheet → เลือกเล่มและกด **“สร้างนิยายทั้งเล่ม”** ครั้งเดียว → ระบบสร้างงานแบบ queue ทีละบท/ฉากตามลำดับ `Analyst → Writer → Editor → Continuity Check` → เก็บผลทุกขั้นให้ตรวจย้อนหลัง → เมื่อครบทั้งเล่มให้ผู้เขียนตรวจและอนุมัติ โดย **ห้ามแก้ Canon อัตโนมัติ**

ต้องมี **สองโหมด**:
- **Review Mode**: รอผู้เขียนอนุมัติแต่ละบทก่อนเดินต่อ (ค่าเริ่มต้น)
- **Batch Mode**: หลังผู้เขียนยืนยันขอบเขตเล่มและงบแล้ว ระบบเดินงานต่อเนื่องทีละบท; หยุดเมื่อมีปัญหาสำคัญ/ขัด Canon/เกินงบ; ผู้เขียนอนุมัติผลงานรวมท้ายเล่มได้ โดยทุกบทเป็น Draft ตลอดเวลา

## 1) ข้อกำหนดก่อนเริ่มพัฒนา

1. อ่านโครงสร้างโปรเจกต์จริงและไฟล์ `Novel_Master_AI_Analyst_Implementation.md` ถ้ามี เพื่อ **reuse** pipeline วิเคราะห์และ approval gate เดิม
2. ตรวจสอบสิทธิ์เชื่อม Google Sheets/Docs และ API ที่มีจริง ห้ามเดา environment variables หรือสร้าง API key; key ต้องอยู่ backend เท่านั้น
3. แสดงแผนไฟล์ที่จะเพิ่ม/แก้ และระบุ migration หากต้องเปลี่ยน schema; ไม่ลบข้อมูลเดิม
4. พัฒนาแบบ incremental: data model → backend job runner → UI → integration tests → end-to-end demo
5. ถ้ายังไม่มี AI API ให้ทำ **dry-run/test adapter** ที่ติดป้ายจำลองชัดเจน และยังใช้การคัดลอก prompt/manual workflow เดิมได้ ห้ามแสดงผล mock ว่าเป็นผลจริง

## 2) UX / หน้าจอ

เพิ่มแท็บหรือส่วน **“สร้างนิยายทั้งเล่ม”** ใน AI Workspace เดิม:

- เลือก `novel_id`, เล่ม, Draft outline version, จำนวนบท/ฉาก, เป้าหมายความยาวต่อบท, โหมด Review/Batch
- แสดง **Preflight**: outline ครบไหม, Canon snapshot, ตัวละคร, Timeline, unresolved issues, estimated input/output token และ **งบสูงสุด**; ประมาณค่าใช้จ่ายเป็นช่วง/คำเตือน ไม่รับรองตัวเลข
- ปุ่ม **“เริ่มสร้างทั้งเล่ม”** ต้องมี confirmation สรุปจำนวนบท งบ และสิ่งที่จะเขียน (Draft เท่านั้น)
- หน้าสถานะ: `queued / analyzing / writing / editing / continuity_check / needs_review / paused / completed / failed / cancelled`
- Progress ต่อบท/ฉาก + token จริง + cost ที่คำนวณจากราคา provider ที่กำหนดค่าไว้ + cache hits + error
- แต่ละบทมี expandable stages: input references, Analyst issues, Writer draft, Editor corrections, continuity report, diff ก่อน/หลัง, source links, model/prompt version
- ปุ่ม **Pause / Resume / Cancel / Retry failed step** และ **แก้ไขบทนี้แล้วรันตรวจซ้ำ**; ห้าม retry ทั้งเล่มโดยไม่จำเป็น
- สถานะ **ต้องมาจาก backend จริง** ไม่ใช่ progress จำลอง
- Export รวมเป็น Markdown และ/หรือ Google Docs หลังผู้เขียนเลือก; การบันทึก Sheet Draft ต้องขอสิทธิ์และคำยืนยันก่อน

## 3) State machine และ Approval

```text
outline_draft
  -> outline_review
  -> outline_approved (ผู้เขียนยืนยัน)
  -> preflight
  -> queued
  -> chapter[n].analysis
  -> chapter[n].writing
  -> chapter[n].editing
  -> chapter[n].continuity_check
  -> chapter[n].needs_review (Review Mode)
       -> chapter[n].approved_by_user -> chapter[n+1]
  -> chapter[n+1] (Batch Mode ถ้าไม่มี blocking issues)
  -> book_continuity_audit
  -> book_needs_review
  -> book_draft_approved_by_user
```

- **Approval สำหรับบันทึก outline เป็น Draft ≠ อนุมัติ Canon**
- **Approval สำหรับเริ่ม Batch** อนุญาตให้สร้าง Draft ภายในขอบเขตและงบที่ระบุเท่านั้น ไม่อนุญาตให้แก้ Canon, เผยแพร่, หรือลบต้นฉบับ
- หากแก้ outline / Canon snapshot / rule version หลังเริ่มงาน ให้แจ้งว่า output ที่ได้รับผลกระทบ **stale** และเสนอ rerun เฉพาะบทที่เกี่ยวข้อง
- หาก AI พบ blocking issue ที่แก้ไม่ได้โดยไม่เปลี่ยนพล็อต ต้อง pause ให้ผู้เขียนตัดสินใจ ไม่ให้ AI แต่ง Canon ใหม่เอง

## 4) Pipeline ต่อบท

1. **Pre-check แบบไม่ใช้ AI**: schema, ความครบของ outline, rule-based naming, prohibited reveal, chapter dependencies
2. **Selective Retrieval**: ดึงเฉพาะ Canon, Draft, character facts, timeline, story memory ที่เกี่ยวข้องกับบทนั้น; เก็บ source_id และ version
3. **Analyst**: ตรวจเหตุและผล ข้อขัดแย้ง ความรู้ของตัวละคร จุดที่ห้ามเฉลย และ outline constraints; structured JSON พร้อม severity และ evidence
4. **Writer**: เขียนทีละฉากแล้วรวมเป็นบท โดยรับ **approved outline + relevant evidence + short story memory + Analyst decisions** ไม่รับประวัติ Agent ทั้งหมด
5. **Editor**: ตรวจภาษาไทย น้ำเสียง บทพูด คำหยาบที่ไม่เข้าบริบท ชื่อเรียกและอาวุธ; เสนอ diff ที่ตรวจย้อนกลับได้
6. **Continuity Check**: ตรวจเทียบ outline/Canon และ state หลังบท; แยก `blocking` กับ `warning`; ทำ targeted rewrite เฉพาะฉากได้สูงสุดจำนวนรอบที่ตั้งค่า (เช่น 2 รอบ) แล้ว pause
7. **Story Memory Update**: สร้าง delta ว่าเหตุการณ์อะไรเกิดขึ้น, ใครรู้อะไร, สถานที่, ความสัมพันธ์, สิ่งของ, ปริศนาค้าง; อัปเดต memory **เฉพาะตาม Draft ที่ยอมรับใน workflow** ไม่ใช่ Canon
8. **Checkpoint**: บันทึกสถานะ job และ outputs ก่อนเริ่มบทถัดไป เพื่อ resume หลัง browser ปิดหรือ server restart ได้ หาก backend รองรับ persistent queue

## 5) ประหยัด Token และควบคุมงบ

- ไม่ส่งต้นฉบับทั้งเล่มซ้ำให้ทุก Agent; ส่ง scene + neighboring context + compact memory + retrieved Canon
- ใช้โปรแกรมธรรมดาสำหรับตรวจ string/regex และ structured rules ก่อน AI
- Cache ตาม `content_hash + outline_version + canon_snapshot_id + rules_version + model + prompt_version`
- Prompt แต่ละ Agent ต้องสั้น มี schema และมี token limit ตามขั้น; หลีกเลี่ยง Agent สนทนากันหลายรอบโดยไร้เหตุผล
- **Token budget** ทั้งงานและรายบท, **cost ceiling** และ max retries; หยุดก่อนเกินวงเงินเมื่อประมาณได้ ไม่รับประกัน exact ceiling ในกรณี provider ส่ง usage ช้า
- เก็บ input/output tokens และ cache tokens จาก provider เมื่อมีจริง; แยก estimate กับ actual; มีตัวเลือกโมเดลต่างกันตามความยาก แต่ห้ามสมมติว่าทุกรุ่น/ราคาใช้ได้
- อย่าบังคับใช้ RAG หากฐานข้อมูลยังเล็ก: เริ่มจาก filtered lookup + indexed text; เพิ่ม embeddings เมื่อมีเหตุผลด้านขนาด/คุณภาพ

## 6) Data model (ตัวอย่าง ปรับให้เข้ากับ DB จริง)

```json
{
  "book_job_id": "job_example",
  "novel_id": "NV02",
  "volume_no": 1,
  "mode": "review",
  "outline_version": "draft-v3",
  "canon_snapshot_id": "canon-2026-12-08",
  "rule_version": "rules-v1",
  "status": "queued",
  "chapter_count": 9,
  "current_chapter": 1,
  "token_budget": 250000,
  "max_cost": null,
  "tokens_used_actual": 0,
  "approved_for_draft_generation": false,
  "approved_for_canon_change": false
}
```

Entities/tables ที่ควรมี: `book_jobs`, `chapter_jobs`, `agent_runs`, `issues`, `source_snapshots`, `story_memory_deltas`, `approvals`, `usage_logs`, `draft_versions`; เก็บ timestamps, request idempotency key, retry count, prompt/model version, source references และ error details. ออกแบบ transactional writes / unique constraints เพื่อไม่ให้กดซ้ำแล้วสร้างบทซ้ำ

## 7) กฎทดสอบเฉพาะ The Dying Dawn / NV02 (Draft; ห้ามยกเป็น Canon)

- ในช่วงก่อนเฉลย **คำบรรยาย** เรียกชายชราว่า “ชายชรา” / “ชายแก่”; ห้ามชื่อจริงหลุดจาก narration หรือ speaker label
- **ลูเซี่ยนและดาเคน** ใช้คำเรียกสนิทสนม “ตาแก่” แทน “อาจารย์” ในบทพูดที่เหมาะสม
- ชายชราถือ **ดาบ** ไม่ใช่ไม้เท้า
- ลัทธิอัญเชิญปีศาจ **ใกล้เมืองหลวงเพื่อเบี่ยงเบนความสนใจ** ขณะอีกหน่วยมุ่งบุกบ้านเด็กกำพร้า
- เหตุการณ์ขบวนรถผ่านมา **ประมาณ 20 ปี**; ผู้บุกบ้านเด็กกำพร้า **ไม่รู้ว่าลูเซี่ยนเป็นทารกจากอดีต** และไม่กล่าวถึงเขาในแผนบุก
- การรับรู้พลังของมังกรแท้จำกัดใน **อาณาเขตของตน**; หากชายชรารู้เหตุใกล้เมืองหลวงต้องอธิบายกลไก/เบาะแส ไม่เดาว่ารับรู้ได้ทั่วโลก
- ผู้เขียนต้องสามารถแก้/ยืนยันรายละเอียด Draft ที่ยังเปิดไว้; ห้ามระบบล็อกข้อเสนอเป็น Canon เอง

## 8) Acceptance tests (ต้องทดสอบและรายงานผลจริง)

1. เมื่อยังไม่อนุมัติ outline → เริ่ม Batch ไม่ได้
2. กด Start ซ้ำ → ได้ job เดิมหรือปฏิเสธอย่างปลอดภัย ไม่สร้างบทซ้ำ
3. Batch สร้าง 3 บททดสอบแบบ sequential และบันทึก checkpoints; restart แล้ว Resume ได้โดยไม่เริ่มใหม่ทั้งหมด
4. Review Mode หยุดหลังบทแรก รออนุมัติ
5. พบชื่อจริงก่อนเฉลย/ไม้เท้า/“อาจารย์” ในบทพูดของสองพี่น้อง → แสดง issue พร้อม location และ diff
6. พบลัทธิรู้ตัวตนลูเซี่ยนโดยไม่มีเหตุรองรับ → flag เป็น blocking plot contradiction
7. เมื่อข้อมูล Canon หรือ outline เปลี่ยน → แจ้ง stale และ rerun เฉพาะ affected chapters
8. เกิน token/cost budget หรือ provider error → pause พร้อม Resume/Retry ได้
9. ไม่พบ API key → manual mode ยังใช้งานได้ และไม่อ้างว่ามี AI run จริง
10. ไม่แก้ Canon หรือเผยแพร่ใด ๆ แม้กด Batch; Draft exports ต้องไม่เขียนทับต้นฉบับเดิมโดยไม่ยืนยัน
11. แสดง audit trail ของแต่ละบทว่า Analyst/Writer/Editor แก้อะไรและอ้างข้อมูลไหน

## 9) Deliverables ที่ Codex ต้องส่ง

- รายงาน architecture ที่ตรวจพบจริง พร้อมแผนแก้ไข
- โค้ด feature, schema migration (ถ้าจำเป็น), tests และคำสั่ง run/test
- หน้า UI ที่มีทั้ง Review/Batch และ progress จริง
- วิธีตั้งค่า provider API แบบปลอดภัย (ไม่มี secret ใน repo/browser)
- รายงานทดสอบ: ผ่าน/ไม่ผ่าน/ยังไม่ได้ทดสอบ พร้อมเหตุผล
- ตัวอย่างการรัน **3 บท Draft แบบทดสอบก่อน** แล้วจึงให้ผู้เขียนเปิดใช้ทั้งเล่ม

## 10) คำสั่งเริ่มงานสำหรับ Codex

> อ่านไฟล์ `Novel_Master_Book_Generation_Agent_Spec.md` และ `Novel_Master_AI_Analyst_Implementation.md` ในโปรเจกต์ Novel Master ตรวจ repository ปัจจุบันก่อน แล้วพัฒนา One-Click Book Generation แบบ Sequential Agents (Review + Batch) ตามข้อกำหนด โดย reuse AI Workspace/approval เดิม, เก็บ Draft/Canon แยก, ประหยัด Token, มี persistent checkpoints และ audit trail. เริ่มด้วยการทดสอบ 3 บทและรายงานผลจริงก่อนเปิดใช้งานทั้งเล่ม ห้ามเขียนทับ Canon หรือต้นฉบับโดยไม่ได้รับอนุญาต

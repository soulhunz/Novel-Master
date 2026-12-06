// การตั้งค่าแท็บใน Google Sheet
// ใช้ "ลำดับคอลัมน์" (เริ่มที่ 0) เพื่อไม่ให้พังเมื่อแก้ชื่อหัวคอลัมน์ในชีต
export const SHEET_ID = import.meta.env.VITE_SHEET_ID || '1SiHV74oIhp6KxzfaAFOEQ0xJg2whoYn-vWQVx-LAB5E'

export const SHEETS = {
  // ---- นิยาย / โครงเรื่อง (แท็บเสริม: ถ้ายังไม่มีในชีต แอปจะแสดงวิธีสร้าง) ----
  novels: {
    sheet: 'Novels',
    label: 'นิยาย',
    en: 'Novels',
    icon: 'auto_stories',
    color: 'clay',
    titleCol: 1,
    subtitleCols: [3],
    chipCols: [2, 5],
    optional: true,
    hidden: true, // ไม่แสดงในเมนูแบบตาราง (มีหน้าของตัวเอง)
    expectHeader: /^novel\s*id/i
  },
  plot: {
    sheet: 'Plot_Outline',
    label: 'โครงเรื่อง',
    en: 'Plot Outline',
    icon: 'menu_book',
    color: 'clay',
    titleCol: 5,
    subtitleCols: [6],
    chipCols: [2, 3, 4],
    optional: true,
    hidden: true,
    expectHeader: /^plot\s*id/i
  },
  islands: {
    sheet: 'Islands_World',
    label: 'เกาะ / โลก',
    en: 'Islands',
    icon: 'public',
    color: 'sage',
    titleCol: 1,
    subtitleCols: [2],
    chipCols: []
  },
  characters: {
    sheet: 'Characters',
    label: 'ตัวละคร',
    en: 'Characters',
    icon: 'groups',
    color: 'clay',
    titleCol: 1,
    subtitleCols: [4, 5],
    chipCols: [3, 2],
    groupCol: 3,
    // ข้อมูลตัวตนที่แสดงข้างรูปในหน้ารายละเอียด: บทบาท, เกาะต้นทาง, เผ่าพันธุ์/อายุ/เพศ, จุดเด่นภายนอก, นิสัยหลัก
    profileCols: [3, 2, 4, 5, 6]
  },
  races: {
    sheet: 'Races',
    label: 'เผ่าพันธุ์',
    en: 'Races',
    icon: 'diversity_3',
    color: 'moss',
    titleCol: 1,
    subtitleCols: [2],
    chipCols: []
  },
  factions: {
    sheet: 'Factions',
    label: 'ขั้วอำนาจ / องค์กร',
    en: 'Factions',
    icon: 'shield',
    color: 'slate',
    titleCol: 1,
    subtitleCols: [3],
    chipCols: [2, 7],
    groupCol: 2
  },
  monsters: {
    sheet: 'Monsters',
    label: 'มอนสเตอร์',
    en: 'Monsters',
    icon: 'pest_control',
    color: 'rose',
    titleCol: 1,
    subtitleCols: [6],
    chipCols: [2, 3],
    groupCol: 2,
    optional: true,
    expectHeader: /^monster\s*id/i
  },
  // ---- บันทึกของตัวละคร (อ้างอิง Character ID) — แสดงในหน้ารายละเอียดตัวละครด้วย ----
  battles: {
    sheet: 'Battle_Records',
    label: 'บันทึกการต่อสู้',
    en: 'Battle Records',
    icon: 'sports_kabaddi',
    color: 'rose',
    titleCol: 8,
    subtitleCols: [9],
    chipCols: [16, 1, 10],
    groupCol: 16, // ประเภท / ระดับเหตุการณ์
    optional: true,
    record: true,
    expectHeader: /^battle\s*id/i
  },
  facts: {
    sheet: 'Character_Facts',
    label: 'ข้อเท็จจริงตัวละคร',
    en: 'Character Facts',
    icon: 'fact_check',
    color: 'steel',
    titleCol: 7,
    subtitleCols: [9],
    chipCols: [1, 6, 5],
    groupCol: 6,
    optional: true,
    record: true,
    expectHeader: /^fact\s*id/i
  },
  events: {
    sheet: 'Character_Events',
    label: 'เหตุการณ์ตัวละคร',
    en: 'Character Events',
    icon: 'event_note',
    color: 'sage',
    titleCol: 7,
    subtitleCols: [8],
    chipCols: [5, 6, 13],
    groupCol: 6,
    optional: true,
    record: true,
    expectHeader: /^event\s*id/i
  },
  conflicts: {
    sheet: 'Canon_Conflicts',
    label: 'ประเด็น Canon ที่รอแก้',
    en: 'Canon Conflicts',
    icon: 'report_problem',
    color: 'ochre',
    titleCol: 5,
    subtitleCols: [6],
    chipCols: [2, 9, 4],
    groupCol: 9,
    optional: true,
    record: true,
    expectHeader: /^issue\s*id/i
  },
  links: {
    sheet: 'Cross_Links',
    label: 'ความเชื่อมโยง',
    en: 'Cross Links',
    icon: 'hub',
    color: 'plum',
    titleCol: 3,
    subtitleCols: [1, 2, 4],
    chipCols: [6]
  },
  skills: {
    sheet: 'Skills',
    label: 'สกิล',
    en: 'Skills',
    icon: 'auto_fix_high',
    color: 'ochre',
    titleCol: 1,
    subtitleCols: [6],
    chipCols: [2, 3, 4]
  },
  timeline: {
    sheet: 'Plot_Timeline',
    label: 'ไทม์ไลน์เนื้อเรื่อง',
    en: 'Plot Timeline',
    icon: 'timeline',
    color: 'rose'
  },
  power: {
    sheet: 'Power_System',
    label: 'ระบบพลัง',
    en: 'Power System',
    icon: 'bolt',
    color: 'steel'
  }
}

// รูปแบบรหัสที่ใช้อ้างอิงข้ามตาราง เช่น B-001 (ศึก), CF-001 (ข้อเท็จจริง), EV-NV01-S1V1C03 (เหตุการณ์), CON-001, ISL01-MC, LND01, RFT01, MON-001, RAC01, FAC03, SRC-TEC, TEC-001, GLB-FAC01
export const ID_PATTERN =
  /\b(?:NV\d{2}(?:-S\d+(?:V\d+)?(?:C\d+)?)?|GLB-[A-Z]{3}\d{2}|(?:ISL|LND|RFT)\d{2}(?:-[A-Z]{2,4}\d*)?|RAC\d{2}|FAC\d{2}|LNK\d{2}|SRC-[A-Z]{3}|(?:MNA|AUR|DIV|VOD|TEC|MON|CF|CON)-\d{3}|B-\d{3}|EV-NV\d{2}(?:-S\d+(?:V\d+)?(?:C\d+)?)?)\b/g

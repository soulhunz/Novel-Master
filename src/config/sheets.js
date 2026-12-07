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
    profileCols: [3, 2, 4, 5, 6],
    // จัดกลุ่มคอลัมน์ในหน้ารายละเอียดตามชื่อหัวคอลัมน์ (คอลัมน์ที่ไม่เข้ากลุ่มใดแสดงด้านบน)
    sections: [
      { title: 'การต่อสู้', icon: 'sports_kabaddi', match: /การต่อสู้|combat|ชนะใคร|แพ้ใคร|defeated|lost to|battle|การปะทะ/i },
      {
        title: 'ลักษณะภายนอก / การออกแบบ',
        icon: 'palette',
        match: /โครงหน้า|สีผม|ทรงผม|ดวงตา|สีตา|สีผิว|รูปร่าง|^หู|เขา \/ นอ|ปีก|รอยแผล|เครื่องแต่งกาย|เครื่องประดับ|อาวุธ \/ สิ่งของ|silhouette|ชุดสี|สีหน้า|ท่าทาง|ลิงก์ภาพ|สิ่งที่เห็นจากภาพ|ความตรงกับ canon|สถานะการออกแบบ/i
      },
      { title: 'สถานะ / แหล่งข้อมูล', icon: 'fact_check', match: /บทที่เกี่ยวข้อง|plot ids|ประเด็น canon|character status|แหล่งข้อมูล|appearance status|status notes/i, collapsed: true }
    ]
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
  // ---- รูปหลายร่าง (แสดงในหน้าตัวละคร ไม่มีเมนูของตัวเอง) ----
  images: {
    sheet: 'Character_Images',
    label: 'รูปตัวละคร',
    en: 'Character Images',
    icon: 'photo_library',
    color: 'clay',
    titleCol: 2,
    subtitleCols: [6],
    chipCols: [1],
    optional: true,
    hidden: true,
    expectHeader: /^image\s*id/i
  },
  // ---- ฉบับร่าง (ยังไม่เป็น Canon) ----
  draftDragon: {
    sheet: 'Draft_Dragon_History',
    label: 'ร่าง: ประวัติมังกร',
    en: 'Draft · Dragon History',
    icon: 'edit_note',
    color: 'plum',
    titleCol: 2,
    subtitleCols: [3],
    chipCols: [1, 7],
    groupCol: 1,
    optional: true,
    expectHeader: /^draft\s*id/i
  },
  // ชื่อแท็บเดิม Draft_Story_01 → เปลี่ยนเป็น Draft_Story_02 (เรื่องของลูเซี่ยน · รหัส S01-... คงไว้เป็นรหัสเก่า)
  draftStory02: {
    sheet: 'Draft_Story_02',
    label: 'ร่าง: Story 02',
    en: 'Draft · Story 02 (Lucien)',
    icon: 'edit_note',
    color: 'plum',
    titleCol: 2,
    subtitleCols: [3],
    chipCols: [1, 5],
    groupCol: 1,
    optional: true,
    expectHeader: /^draft\s*id/i
  },
  draftNovelIndex: {
    sheet: 'Draft_Novel_Index',
    label: 'ร่าง: ลำดับนิยาย',
    en: 'Draft · Novel Index',
    icon: 'format_list_numbered',
    color: 'plum',
    titleCol: 2,
    subtitleCols: [3, 5],
    chipCols: [0, 1, 6],
    optional: true,
    expectHeader: /^ลำดับเผยแพร่/
  },
  draftMonsters: {
    sheet: 'Draft_Monsters',
    label: 'ร่าง: ปีศาจ',
    en: 'Draft · Monsters',
    icon: 'pest_control',
    color: 'plum',
    titleCol: 1,
    subtitleCols: [2],
    chipCols: [3, 4],
    optional: true,
    expectHeader: /^monster\s*id/i
  },
  draftDemonRanks: {
    sheet: 'Draft_Demon_Ranks',
    label: 'ร่าง: ระดับปีศาจ',
    en: 'Draft · Demon Ranks',
    icon: 'stairs',
    color: 'plum',
    titleCol: 2,
    subtitleCols: [3],
    chipCols: [1],
    optional: true,
    expectHeader: /^รหัสระดับ/
  },
  draftPowerRanks: {
    sheet: 'Draft_Power_Ranks',
    label: 'ร่าง: ระดับพลัง',
    en: 'Draft · Power Ranks',
    icon: 'leaderboard',
    color: 'plum',
    titleCol: 3,
    subtitleCols: [4],
    chipCols: [1, 2],
    groupCol: 1,
    optional: true,
    expectHeader: /^id$/i
  },
  draftRenIndex: {
    sheet: 'Draft_Ren_Cinematic_Index',
    label: 'ร่าง: ฉบับจัดซีนของเรน',
    en: 'Draft · Ren Cinematic Index',
    icon: 'video_library',
    color: 'plum',
    titleCol: 1,
    subtitleCols: [2, 5],
    chipCols: [0],
    optional: true,
    expectHeader: /^เล่ม$/
  },
  // ---- ข้อมูลของหน้าสตอรีบอร์ด (ตามแท็บ Draft_Web_Display_Guide) — ไม่มีเมนูของตัวเอง ----
  webScenes: {
    sheet: 'Draft_Web_Scenes',
    label: 'ร่าง: ซีนสำหรับเว็บ',
    en: 'Draft · Web Scenes',
    icon: 'movie_filter',
    color: 'plum',
    titleCol: 5,
    subtitleCols: [7],
    chipCols: [1],
    optional: true,
    hidden: true,
    expectHeader: /^scene_id$/i
  },
  sceneDialogues: {
    sheet: 'Draft_Scene_Dialogues',
    label: 'ร่าง: บทสนทนาในซีน',
    en: 'Draft · Scene Dialogues',
    icon: 'forum',
    color: 'plum',
    titleCol: 7,
    subtitleCols: [8],
    chipCols: [6, 1],
    optional: true,
    hidden: true,
    expectHeader: /^dialogue_id$/i
  },
  draftStoryboards: {
    sheet: 'Draft_Storyboards',
    label: 'ร่าง: สตอรีบอร์ด',
    en: 'Draft · Storyboards',
    icon: 'movie_filter',
    color: 'plum',
    titleCol: 2,
    subtitleCols: [3],
    chipCols: [1, 5],
    groupCol: 1,
    optional: true,
    expectHeader: /^storyboard\s*id/i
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
  /\b(?:(?:S|NV)\d{2}-SB\d{2,3}(?:-L\d{3})?|NV\d{2}-V\d+-C\d+-SC\d+(?:-L\d{3})?|DS\d{2}-MON\d{3}|DEM-R\d+|DEM-OVER|DEMON-OFFICE|MON-EX|UPS-(?:RULE|SUB)|(?:UPS|DEM|DRA|HUM|CEL|MONMAP|SKILL|COMPARE|CROSS)-\d+|S\d{2}-D\d{3}|NV\d{2}(?:-S\d+(?:V\d+)?(?:C\d+)?)?|GLB-[A-Z]{3}\d{2}|(?:ISL|LND|RFT)\d{2}(?:-[A-Z]{2,4}\d*)?|RAC\d{2}|FAC\d{2}|LNK\d{2}|SRC-[A-Z]{3}|(?:MNA|AUR|DIV|VOD|TEC|MON|CF|CON|IMG)-\d{3}|B-\d{3}|DH-\d{3}|S\d{2}-\d{3}|(?:[A-Z]{2}\d{2}|DH)-CHAR\d{2}|EV-NV\d{2}(?:-S\d+(?:V\d+)?(?:C\d+)?)?)\b/g

<template>
  <q-card flat bordered class="q-pa-md" style="max-width: 900px">
    <div class="text-subtitle1 text-weight-medium q-mb-sm">
      <q-icon name="info" color="clay" class="q-mr-xs" />ยังไม่มีแท็บโครงเรื่องในชีต
    </div>
    <p>เพิ่ม 2 แท็บใน Google Sheet (ชื่อแท็บต้องตรงตามนี้) แล้วกด ⟳</p>

    <div class="field-label">แท็บ <b>Novels</b> — นิยาย 1 เรื่อง = 1 แถว</div>
    <pre class="setup-pre">{{ novelsHeader }}</pre>

    <div class="field-label q-mt-md">แท็บ <b>Plot_Outline</b> — โครงเรื่อง</div>
    <pre class="setup-pre">{{ plotHeader }}</pre>
    <ul class="q-mt-sm q-pl-md text-body2" style="line-height: 1.9">
      <li>เว้น <b>เล่ม</b> และ <b>ตอน</b> ว่าง = เรื่องย่อของทั้งซีซัน</li>
      <li>เว้น <b>ตอน</b> ว่าง = เรื่องย่อของเล่มนั้น</li>
      <li>ใส่ครบ = โครงเรื่องรายตอน</li>
      <li>ช่อง Novel ID ต้องตรงกับแท็บ Novels เช่น <code>NV01</code> — ช่องตัวละคร/ฉาก ใส่รหัสได้ เช่น <code>ISL01-MC, ISL01-ALY</code></li>
    </ul>
  </q-card>
</template>

<script setup>
const novelsHeader = ['Novel ID', 'ชื่อนิยาย (Title)', 'แนว (Genre)', 'เรื่องย่อ (Synopsis)', 'โลก / เกาะหลัก (World)', 'สถานะ (Status)', 'หมายเหตุ (Notes)'].join('\t')
const plotHeader = ['Plot ID', 'Novel ID', 'ซีซัน (Season)', 'เล่ม (Volume)', 'ตอน (Chapter)', 'ชื่อ (Title)', 'โครงเรื่อง (Outline)', 'ตัวละคร (Characters)', 'ฉาก / เกาะ (Setting)', 'ปมที่ปูไว้ (Foreshadowing)', 'สถานะ (Status)', 'ลิงก์ต้นฉบับ (Doc)'].join('\t')
</script>

<style scoped>
.setup-pre {
  background: var(--surface-2); border: 1px solid var(--line); border-radius: 8px;
  padding: 10px 12px; white-space: pre-wrap; font-size: 13px; margin: 6px 0 0;
}
</style>

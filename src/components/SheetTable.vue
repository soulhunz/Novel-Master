<template>
  <div class="sheet-wrap" :class="{ 'sticky-name': $q.screen.gt.sm }">
    <table class="sheet">
      <thead>
        <tr>
          <th class="c-num sticky s0"></th>
          <th class="c-img sticky s1">รูป</th>
          <th v-for="c in columns" :key="c.i" :class="colClass(c)" :style="{ minWidth: c.w, maxWidth: c.w }">
            <div>{{ c.h.th }}</div>
            <div v-if="c.h.en" class="sheet-en">{{ c.h.en }}</div>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, ri) in rows" :key="row.id || ri" @click="openId(row.id)">
          <td class="c-num sticky s0">{{ ri + 1 }}</td>
          <td class="c-img sticky s1">
            <EntityImage :src="rowImage(row, headers)" :icon="def.icon" width="64px" />
          </td>
          <td v-for="c in columns" :key="c.i" :class="colClass(c)" :style="{ minWidth: c.w, maxWidth: c.w }">
            <!-- ตัดข้อความยาวเหลือไม่กี่บรรทัด — คลิกแถวเพื่อดูแบบเต็ม -->
            <div class="cell-clamp">
              <span v-if="c.i === 0" class="text-weight-bold">{{ row.cells[0] }}</span>
              <span v-else-if="c.i === def.titleCol" class="text-weight-bold">{{ row.cells[c.i] }}</span>
              <LinkedText v-else :text="row.cells[c.i]" />
            </div>
          </td>
        </tr>
        <tr v-if="!rows.length">
          <td :colspan="columns.length + 2" class="text-center text-grey q-pa-lg">ไม่พบข้อมูล</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useDetail } from '@/composables/useDetail'
import { ID_PATTERN } from '@/config/sheets'
import { findImageCol, rowImage } from '@/utils/image'
import LinkedText from './LinkedText.vue'
import EntityImage from './EntityImage.vue'

const props = defineProps({
  headers: { type: Array, required: true },
  rows: { type: Array, required: true },
  def: { type: Object, required: true }
})
const { openId } = useDetail()

const columns = computed(() => {
  const imgCol = findImageCol(props.headers)
  return props.headers
    .map((h, i) => ({ h, i, w: colWidth(i) }))
    .filter(c => c.i !== imgCol)
})

// ความกว้างคอลัมน์ตามความยาวข้อความที่ยาวที่สุดในคอลัมน์
function colWidth (i) {
  if (i === 0) return '110px'
  if (i === props.def.titleCol) return '200px'
  // รหัสที่ถูกแสดงเป็น "ชื่อ (ID)" จะยาวขึ้น จึงบวกเผื่อไว้
  const idRe = new RegExp(ID_PATTERN.source, 'g')
  const max = Math.max(0, ...props.rows.map(r => {
    const t = r.cells[i] || ''
    return t.length + (t.match(idRe) || []).length * 22
  }))
  return max <= 20 ? '130px' : max <= 50 ? '200px' : '280px'
}

function colClass (c) {
  if (c.i === 0) return 'sticky s2'
  if (c.i === props.def.titleCol) return 'name-col'
  return ''
}
</script>

<style lang="scss">
.sheet-wrap {
  --sheet-bg: var(--surface);
  --sheet-head: var(--surface-2);
  --sheet-line: var(--line);
  --sheet-hover: var(--hover);
  overflow: auto;
  max-height: calc(100vh - 170px);
  border: 1px solid var(--sheet-line);
  border-radius: 10px;
  background: var(--sheet-bg);
}
.sheet {
  border-collapse: separate;
  border-spacing: 0;
  font-size: 13.5px;
  line-height: 1.55;
  th, td {
    border-right: 1px solid var(--sheet-line);
    border-bottom: 1px solid var(--sheet-line);
    padding: 6px 10px;
    vertical-align: top;
    text-align: left;
    background: var(--sheet-bg);
  }
  thead th {
    position: sticky;
    top: 0;
    z-index: 2;
    background: var(--sheet-head);
    font-weight: 600;
    color: var(--text);
    vertical-align: bottom;
  }
  tbody tr { cursor: pointer; }
  tbody tr:hover td { background: var(--sheet-hover); }
  .sheet-en { font-size: 11px; font-weight: 400; opacity: .6; }
  .c-num {
    width: 40px; min-width: 40px; text-align: center;
    background: var(--sheet-head); color: var(--text-2); font-size: 12px;
  }
  .c-img { width: 86px; min-width: 86px; }
  td { white-space: pre-wrap; word-break: break-word; }
  .cell-clamp {
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; line-clamp: 4;
    overflow: hidden;
  }
  .sticky { position: sticky; z-index: 1; }
  thead .sticky { z-index: 3; }
  .s0 { left: 0; }
  .s1 { left: 40px; }
  .s2 { left: 126px; box-shadow: 2px 0 0 var(--sheet-line); }
}
.sticky-name .sheet .name-col {
  position: sticky; left: 236px; z-index: 1;
  box-shadow: 2px 0 0 var(--sheet-line);
}
.sticky-name .sheet thead .name-col { z-index: 3; }
.sticky-name .sheet .s2 { box-shadow: none; }
</style>

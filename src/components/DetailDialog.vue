<template>
  <q-dialog v-model="detail.open" @hide="close" :maximized="$q.screen.lt.sm">
    <q-card v-if="entry" style="width: 760px; max-width: 95vw; border-radius: 14px">
      <q-card-section class="row items-center no-wrap q-gutter-sm" style="border-bottom: 1px solid var(--line)">
        <q-btn v-if="detail.stack.length > 1" flat round dense icon="arrow_back" @click="back" />
        <q-icon :name="def.icon" :color="def.color" size="26px" />
        <div class="col">
          <div class="field-label">{{ def.label }} · {{ entry.row.id }}</div>
          <div class="text-h6 ellipsis-2-lines">{{ title }}</div>
        </div>
        <q-btn flat round dense icon="close" @click="close" />
      </q-card-section>

      <q-card-section class="scroll" style="max-height: 72vh">
        <div v-if="entry.key !== 'power'" class="row justify-center q-mb-md">
          <!-- หน้าเว็บเป็นแบบอ่านอย่างเดียว ยกเว้นการอัปโหลดรูปตัวละคร -->
          <ImageUploader v-if="entry.key === 'characters'" :key="entry.row.id" :id="entry.row.id" :src="image" :icon="def.icon" />
          <EntityImage v-else :src="image" :icon="def.icon" width="200px" icon-size="48px" label="พื้นที่สำหรับรูป" />
        </div>
        <div v-for="(h, i) in headers" :key="i" v-show="entry.row.cells[i] && i !== imageCol" class="q-mb-md">
          <div class="field-label">{{ h.th }}<span v-if="h.en"> · {{ h.en }}</span></div>
          <div class="text-body1">
            <LinkedText :text="entry.row.cells[i]" />
          </div>
        </div>

        <!-- บันทึกที่อ้างถึงรหัสนี้ (การต่อสู้ / ข้อเท็จจริง / เหตุการณ์ / ประเด็น Canon) -->
        <template v-for="g in recordGroups" :key="g.key">
          <q-separator class="q-my-md" />
          <div class="field-label q-mb-sm">
            <q-icon :name="g.icon" :color="g.color" size="16px" class="q-mr-xs" />{{ g.label }} ({{ g.items.length }})
          </div>
          <q-list dense class="record-list">
            <q-item v-for="r in g.items" :key="r.id" clickable class="record-item" @click="openId(r.id)">
              <q-item-section>
                <q-item-label class="ellipsis-2-lines">{{ r.name }}</q-item-label>
                <q-item-label v-if="r.sub" caption class="ellipsis-2-lines">{{ r.sub }}</q-item-label>
              </q-item-section>
              <q-item-section side top>
                <q-item-label caption>{{ r.id }}</q-item-label>
                <q-item-label v-if="r.tag" caption>{{ r.tag }}</q-item-label>
              </q-item-section>
            </q-item>
          </q-list>
        </template>

        <template v-if="backRefs.length">
          <q-separator class="q-my-md" />
          <div class="field-label q-mb-sm">ถูกอ้างอิงใน ({{ backRefs.length }})</div>
          <div class="q-gutter-xs">
            <q-chip
              v-for="r in backRefs" :key="r.id" clickable dense
              outline :color="r.color" :icon="r.icon"
              @click="openId(r.id)"
            >{{ shortName(r.name) }} <span class="q-ml-xs" style="opacity:.7">({{ r.id }})</span></q-chip>
          </div>
        </template>
      </q-card-section>
    </q-card>
    <q-card v-else-if="detail.stack.length" style="min-width: 300px">
      <q-card-section>ไม่พบข้อมูลรหัส <b>{{ currentId }}</b></q-card-section>
      <q-card-actions align="right"><q-btn flat label="ปิด" @click="close" /></q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { computed } from 'vue'
import { useQuasar } from 'quasar'
import { SHEETS } from '@/config/sheets'
import { useNovelData } from '@/composables/useNovelData'
import { useDetail } from '@/composables/useDetail'
import LinkedText from './LinkedText.vue'
import ImageUploader from './ImageUploader.vue'
import EntityImage from './EntityImage.vue'
import { findImageCol, rowImage } from '@/utils/image'
import { shortName } from '@/utils/names'

const $q = useQuasar()
const { idIndex, tables } = useNovelData()
const { detail, openId, back, close } = useDetail()

const currentId = computed(() => detail.stack[detail.stack.length - 1])
const entry = computed(() => idIndex.value.get(currentId.value))
const def = computed(() => SHEETS[entry.value?.key] || {})
const headers = computed(() =>
  entry.value?.headers || tables.value[entry.value?.key]?.headers || []
)
const imageCol = computed(() => findImageCol(headers.value))
const image = computed(() => entry.value ? rowImage(entry.value.row, headers.value) : '')
const title = computed(() => {
  const e = entry.value
  if (!e) return ''
  return e.key === 'power' ? e.row.cells[1] : e.row.cells[def.value.titleCol ?? 1]
})

// รายการอื่นที่กล่าวถึงรหัสนี้ — แท็บแบบบันทึก (record: true) แยกเป็นหมวด ที่เหลือแสดงเป็นชิป
const refs = computed(() => {
  const id = currentId.value
  if (!id) return []
  const re = new RegExp(`\\b${id.replace(/[-]/g, '\\-')}\\b`)
  const out = []
  for (const [otherId, hit] of idIndex.value) {
    if (otherId === id || hit.key === 'power') continue
    if (hit.row.cells.slice(1).some(c => re.test(c))) {
      const d = SHEETS[hit.key]
      const c = hit.row.cells
      out.push({
        id: otherId, key: hit.key, record: !!d.record, name: c[d.titleCol ?? 1] || otherId,
        sub: (d.subtitleCols || []).map(i => c[i]).filter(Boolean).join(' · '),
        tag: c[(d.chipCols || [])[0]] || '', color: d.color, icon: d.icon
      })
    }
  }
  return out
})
const backRefs = computed(() => refs.value.filter(r => !r.record))
const recordGroups = computed(() => Object.entries(SHEETS)
  .filter(([, d]) => d.record)
  .map(([key, d]) => ({ key, label: d.label, icon: d.icon, color: d.color, items: refs.value.filter(r => r.key === key) }))
  .filter(g => g.items.length))
</script>

<style scoped>
.record-list { border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
.record-item + .record-item { border-top: 1px solid var(--line); }
</style>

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

// รายการอื่นที่กล่าวถึงรหัสนี้
const backRefs = computed(() => {
  const id = currentId.value
  if (!id) return []
  const re = new RegExp(`\b${id.replace(/[-]/g, '\-')}\b`)
  const out = []
  for (const [otherId, hit] of idIndex.value) {
    if (otherId === id || hit.key === 'power') continue
    if (hit.row.cells.slice(1).some(c => re.test(c))) {
      const d = SHEETS[hit.key]
      out.push({ id: otherId, name: hit.row.cells[d.titleCol ?? 1], color: d.color, icon: d.icon })
    }
  }
  return out
})
</script>

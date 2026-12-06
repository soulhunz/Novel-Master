<template>
  <q-dialog v-model="detail.open" @hide="close" :maximized="$q.screen.lt.sm">
    <q-card v-if="entry" class="detail-card">
      <q-card-section class="row items-center no-wrap q-gutter-sm" style="border-bottom: 1px solid var(--line)">
        <q-btn v-if="detail.stack.length > 1" flat round dense icon="arrow_back" @click="back" />
        <q-icon :name="def.icon" :color="def.color" size="26px" />
        <div class="col">
          <div class="field-label">{{ def.label }} · {{ entry.row.id }}</div>
          <div class="text-h6 ellipsis-2-lines">{{ title }}</div>
        </div>
        <q-btn flat round dense icon="close" @click="close" />
      </q-card-section>

      <q-card-section class="scroll" style="max-height: 78vh">
        <!-- โปรไฟล์: รูป (หลายร่าง) + ตัวตนสรุปจากคอลัมน์ในชีต (def.profileCols) -->
        <div v-if="entry.key !== 'power'" class="profile row no-wrap q-mb-md" :class="{ stacked: $q.screen.lt.sm }">
          <div class="profile-img">
            <!-- หน้าเว็บเป็นแบบอ่านอย่างเดียว ยกเว้นการอัปโหลดรูปตัวละคร -->
            <CharacterGallery v-if="entry.key === 'characters'" :id="entry.row.id" :icon="def.icon" />
            <EntityImage v-else :src="image" :icon="def.icon" width="200px" icon-size="48px" label="พื้นที่สำหรับรูป" zoomable :caption="title" />
          </div>
          <div class="col profile-info">
            <div class="profile-name">{{ title }}</div>
            <div class="field-label q-mb-sm">{{ entry.row.id }}</div>
            <div v-for="p in profile" :key="p.label" class="profile-row">
              <div class="field-label">{{ p.label }}</div>
              <div class="text-body2"><LinkedText :text="p.value" /></div>
            </div>
          </div>
        </div>

        <!-- แท็บ: ข้อมูลทั่วไป / กลุ่มคอลัมน์ (def.sections) / บันทึก / อ้างอิง -->
        <q-tabs v-if="tabs.length > 1" v-model="tab" dense no-caps inline-label align="left" outside-arrows mobile-arrows
          active-color="clay" indicator-color="clay" class="detail-tabs">
          <q-tab v-for="t in tabs" :key="t.key" :name="t.key" :icon="t.icon" :label="t.label">
            <q-badge v-if="t.count" class="soft-badge q-ml-xs" :label="t.count" />
          </q-tab>
        </q-tabs>

        <div class="q-pt-md">
          <!-- ฟิลด์ข้อมูล -->
          <template v-if="activeFields">
            <div v-for="f in activeFields" :key="f.i" class="q-mb-md">
              <div class="field-label">{{ f.h.th }}<span v-if="f.h.en"> · {{ f.h.en }}</span></div>
              <div class="text-body1"><LinkedText :text="f.value" /></div>
            </div>
            <div v-if="!activeFields.length" class="text-grey">ยังไม่มีข้อมูลในหมวดนี้</div>
          </template>

          <!-- บันทึกที่อ้างถึงรหัสนี้ (การต่อสู้ / ข้อเท็จจริง / เหตุการณ์ / ประเด็น Canon) -->
          <template v-else-if="tab === 'records'">
            <template v-for="(g, gi) in recordGroups" :key="g.key">
              <div class="field-label q-mb-sm" :class="{ 'q-mt-lg': gi > 0 }">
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
          </template>

          <template v-else-if="tab === 'refs'">
            <div class="q-gutter-xs">
              <q-chip
                v-for="r in backRefs" :key="r.id" clickable dense
                outline :color="r.color" :icon="r.icon"
                @click="openId(r.id)"
              >{{ shortName(r.name) }} <span class="q-ml-xs" style="opacity:.7">({{ r.id }})</span></q-chip>
            </div>
          </template>
        </div>
      </q-card-section>
    </q-card>
    <q-card v-else-if="detail.stack.length" style="min-width: 300px">
      <q-card-section>ไม่พบข้อมูลรหัส <b>{{ currentId }}</b></q-card-section>
      <q-card-actions align="right"><q-btn flat label="ปิด" @click="close" /></q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useQuasar } from 'quasar'
import { SHEETS } from '@/config/sheets'
import { useNovelData } from '@/composables/useNovelData'
import { useDetail } from '@/composables/useDetail'
import LinkedText from './LinkedText.vue'
import CharacterGallery from './CharacterGallery.vue'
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
// (แท็บ Character_Images แสดงเป็นรูปในแกลเลอรีแล้ว จึงไม่นับ)
const refs = computed(() => {
  const id = currentId.value
  if (!id) return []
  const re = new RegExp(`\\b${id.replace(/[-]/g, '\\-')}\\b`)
  const out = []
  for (const [otherId, hit] of idIndex.value) {
    if (otherId === id || hit.key === 'power' || hit.key === 'images') continue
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

// คอลัมน์ที่สรุปไว้ในส่วนโปรไฟล์ — "เผ่าพันธุ์ / อายุ / เพศ" + "มนุษย์ (RAC01) / 20 / ชาย" แยกเป็นทีละช่อง
const profileCols = computed(() => entry.value?.key === 'power' ? [] : (def.value.profileCols || def.value.chipCols || []))
const profile = computed(() => {
  const cells = entry.value?.row.cells || []
  const out = []
  for (const i of profileCols.value) {
    const v = (cells[i] || '').trim()
    const h = headers.value[i]
    if (!v || !h) continue
    const labels = h.th.split(/\s*\/\s*/)
    const parts = v.split(/\s+\/\s+/)
    if (labels.length > 1 && labels.length === parts.length) labels.forEach((l, k) => out.push({ label: l, value: parts[k] }))
    else out.push({ label: h.th, value: v })
  }
  return out
})
// ไม่แสดงซ้ำ: รหัส, ชื่อ (อยู่ในหัวแล้ว), คอลัมน์รูป, คอลัมน์ที่อยู่ในโปรไฟล์
const hiddenCols = computed(() => entry.value?.key === 'power'
  ? new Set([imageCol.value])
  : new Set([0, def.value.titleCol ?? 1, imageCol.value, ...profileCols.value]))

// แบ่งฟิลด์ตามกลุ่ม (def.sections จับจากชื่อหัวคอลัมน์) — ที่ไม่เข้ากลุ่มใดอยู่ใน "ข้อมูลทั่วไป"
const fieldGroups = computed(() => {
  const cells = entry.value?.row.cells || []
  const sections = def.value.sections || []
  const groups = [{ key: 'general', label: 'ข้อมูลทั่วไป', icon: 'info', fields: [] },
    ...sections.map((s, k) => ({ key: 's' + k, label: s.title, icon: s.icon, match: s.match, fields: [] }))]
  headers.value.forEach((h, i) => {
    const value = (cells[i] || '').trim()
    if (!value || hiddenCols.value.has(i)) return
    const name = h.full || h.th
    const g = groups.find(x => x.match?.test(name)) || groups[0]
    g.fields.push({ i, h, value })
  })
  return groups
})

const tabs = computed(() => {
  const out = fieldGroups.value
    .filter((g, k) => k === 0 || g.fields.length)
    .map(g => ({ key: g.key, label: g.label, icon: g.icon, count: g.key === 'general' ? 0 : g.fields.length }))
  const recCount = recordGroups.value.reduce((a, g) => a + g.items.length, 0)
  if (recCount) out.push({ key: 'records', label: 'บันทึก', icon: 'history_edu', count: recCount })
  if (backRefs.value.length) out.push({ key: 'refs', label: 'ถูกอ้างอิงใน', icon: 'link', count: backRefs.value.length })
  // ข้อมูลทั่วไปว่าง (ทุกอย่างอยู่ในโปรไฟล์/กลุ่มอื่น) → ซ่อน
  return out.filter(t => t.key !== 'general' || fieldGroups.value[0].fields.length || out.length === 1)
})
const tab = ref('general')
watch([currentId, tabs], () => { if (!tabs.value.some(t => t.key === tab.value)) tab.value = tabs.value[0]?.key || 'general' }, { immediate: true })
watch(currentId, () => { tab.value = tabs.value[0]?.key || 'general' })
const activeFields = computed(() => fieldGroups.value.find(g => g.key === tab.value)?.fields || null)
</script>

<style scoped>
.detail-card { width: 820px; max-width: 95vw; border-radius: 14px; }
.profile { gap: 20px; align-items: flex-start; }
.profile.stacked { flex-direction: column; align-items: center; }
.profile.stacked .profile-info { width: 100%; }
.profile-img { flex: none; }
.profile-name { font-size: 1.35rem; font-weight: 600; line-height: 1.35; }
.profile-row { padding: 6px 0; border-top: 1px solid var(--line); }
.profile-row .field-label { margin-bottom: 1px; }
.detail-tabs { border-bottom: 1px solid var(--line); }
.record-list { border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
.record-item + .record-item { border-top: 1px solid var(--line); }
</style>

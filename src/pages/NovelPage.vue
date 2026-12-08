<template>
  <q-page padding>
    <div v-if="!novel" class="text-grey q-pa-xl text-center">
      <q-spinner v-if="state.loading" size="32px" />
      <template v-else>ไม่พบนิยายรหัส <b>{{ id }}</b></template>
    </div>

    <template v-else>
      <!-- หัวเรื่อง -->
      <div class="novel-header q-mb-lg">
        <EntityImage :src="rowImage(novel, novelHeaders)" icon="auto_stories" :width="$q.screen.lt.md ? '76px' : '140px'" icon-size="40px" />
        <div class="novel-heading">
          <div class="field-label">{{ novel.id }}</div>
          <div class="page-title novel-title">{{ novel.cells[NV.title] }}</div>
          <div class="novel-badges q-my-sm">
            <q-badge v-if="novel.cells[NV.genre]" outline color="clay" :label="novel.cells[NV.genre]" />
            <q-badge v-if="novel.cells[NV.status]" class="soft-badge" :label="novel.cells[NV.status]" />
          </div>
          <div class="text-body1"><LinkedText :text="novel.cells[NV.synopsis]" /></div>
          <q-btn v-if="novelDocShown" outline dense no-caps size="sm" color="clay" icon="menu_book" class="q-mt-sm"
            label="อ่านต้นฉบับ" :to="{ name: 'read', params: { vol: nk } }" />
          <div v-if="novel.cells[NV.world]" class="text-body2 q-mt-sm">
            <span class="field-label">โลก / เกาะหลัก:</span> <LinkedText :text="novel.cells[NV.world]" />
          </div>
        </div>
      </div>

      <NovelSetupHelp v-if="!seasons.length && !tables.plot?.headers.length" />
      <div v-else-if="!seasons.length" class="text-grey q-pa-lg">
        ยังไม่มีโครงเรื่องของนิยายนี้ — เพิ่มแถวในแท็บ <b>Plot_Outline</b> โดยใส่ Novel ID = <code>{{ novel.id }}</code>
      </div>

      <template v-else>
        <!-- ซีซัน -->
        <q-tabs v-model="season" align="left" dense no-caps active-color="clay" indicator-color="clay" class="q-mb-md"
          style="border-bottom: 1px solid var(--line)">
          <q-tab v-for="s in seasons" :key="s.key" :name="s.key" :label="s.key" />
        </q-tabs>

        <form v-if="current.volumes.length" class="lt-md mobile-toc q-mb-lg" aria-label="สารบัญ" @submit.prevent="jumpToSelection">
          <label>
            <span class="field-label">เล่ม</span>
            <select v-model="mobileVolume" @change="mobileChapter = ''">
              <option v-for="v in current.volumes" :key="v.key" :value="v.key">{{ volLabel(v) }}</option>
            </select>
          </label>
          <label v-if="mobileChapters.length">
            <span class="field-label">ตอน</span>
            <select v-model="mobileChapter">
              <option value="">ต้นเล่ม</option>
              <option v-for="c in mobileChapters" :key="chAnchor(selectedVolume, c)" :value="chAnchor(selectedVolume, c)">
                ตอนที่ {{ c.cells[PL.chapter] }} {{ c.cells[PL.title] }}
              </option>
            </select>
          </label>
          <q-btn type="submit" outline no-caps color="clay" icon="arrow_downward" label="ไปที่รายการที่เลือก" />
        </form>

        <div class="row q-col-gutter-xl">
          <!-- สารบัญ -->
          <div class="col-3 gt-sm">
            <div class="toc">
              <div class="field-label q-mb-xs">สารบัญ</div>
              <template v-for="v in current.volumes" :key="v.key">
                <!-- พับเป็นรายเล่ม: เปิดทีละเล่ม รายการจึงสั้นพอดีจอเสมอ -->
                <a class="toc-vol row no-wrap items-center" @click="toggleVol(v)">
                  <q-icon :name="openVol === v.key ? 'expand_more' : 'chevron_right'" size="18px" class="q-mr-xs" />
                  <span class="col">{{ volLabel(v) }}</span>
                  <span v-if="v.chapters.length" class="toc-count">{{ v.chapters.length }}</span>
                </a>
                <template v-if="openVol === v.key">
                  <a v-for="c in v.chapters" :key="c.cells[PL.chapter] + c.cells[PL.title]" class="toc-ch"
                    @click="scrollTo(chAnchor(v, c))">ตอนที่ {{ c.cells[PL.chapter] }} {{ c.cells[PL.title] }}</a>
                </template>
              </template>
            </div>
          </div>

          <!-- เนื้อหา -->
          <div class="col-12 col-md-9 reading">
            <q-btn v-if="hasVolume(sk)" outline dense no-caps size="sm" color="clay" icon="menu_book" class="q-mb-md"
              :label="`อ่านต้นฉบับ ${current.key}`" :to="{ name: 'read', params: { vol: sk } }" />
            <div v-for="r in current.intro" :key="'i' + r.cells.join()" class="q-mb-lg">
              <div class="text-h6 q-mb-xs">{{ r.cells[PL.title] || `เรื่องย่อ ${current.key}` }}</div>
              <PlotBody :row="r" :headers="plotHeaders" />
            </div>

            <section v-for="v in current.volumes" :key="v.key" :id="`v-${v.key}`" class="q-mb-xl">
              <div class="vol-title row items-center no-wrap q-gutter-sm">
                <div class="col">{{ volLabel(v) }}</div>
                <q-btn v-if="hasVolume(vk(v))" outline dense no-caps size="sm" color="clay" icon="menu_book"
                  label="อ่านต้นฉบับ" :to="{ name: 'read', params: { vol: vk(v) } }" />
              </div>
              <PlotBody v-if="v.info" :row="v.info" :headers="plotHeaders" class="q-mb-md" />

              <div v-for="c in v.chapters" :key="c.cells[PL.chapter] + c.cells[PL.title]" :id="chAnchor(v, c)" class="chapter">
                <div class="row items-center no-wrap q-gutter-sm">
                  <div class="ch-num">{{ c.cells[PL.chapter] || '•' }}</div>
                  <div class="col text-subtitle1 text-weight-medium">{{ c.cells[PL.title] }}</div>
                  <q-badge v-if="c.cells[PL.status]" class="soft-badge" :label="c.cells[PL.status]" />
                  <q-btn v-if="chNum(c) != null && hasChapter(vk(v), chNum(c))" flat dense no-caps size="sm" color="clay"
                    icon="chrome_reader_mode" label="อ่าน" :to="{ name: 'read', params: { vol: vk(v), ch: String(chNum(c)) } }" />
                  <q-btn v-if="c.id" flat round dense size="sm" icon="open_in_new" @click="openId(c.id)" />
                </div>
                <PlotBody :row="c" :headers="plotHeaders" class="q-mt-xs" />
              </div>
            </section>
          </div>
        </div>
      </template>
    </template>
  </q-page>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useNovelData } from '@/composables/useNovelData'
import { useNovels, NV, PL } from '@/composables/useNovels'
import { useDetail } from '@/composables/useDetail'
import { rowImage } from '@/utils/image'
import LinkedText from '@/components/LinkedText.vue'
import EntityImage from '@/components/EntityImage.vue'
import NovelSetupHelp from '@/components/NovelSetupHelp.vue'
import PlotBody from '@/components/PlotBody.vue'
import { useManuscripts } from '@/composables/useManuscripts'
import { volumeKey, seasonKey, novelKey } from '@/utils/chapters'

const props = defineProps({ id: { type: String, required: true } })
const { state, tables } = useNovelData()
const { novels, novelHeaders, plotHeaders, outlineOf } = useNovels()
const { openId } = useDetail()

const novel = computed(() => novels.value.find(n => n.id.toUpperCase() === props.id.toUpperCase()))
const seasons = computed(() => novel.value ? outlineOf(novel.value.id) : [])
const season = ref('')
watch(seasons, s => { if (!s.some(x => x.key === season.value)) season.value = s[0]?.key || '' }, { immediate: true })
const current = computed(() => seasons.value.find(s => s.key === season.value) || { intro: [], volumes: [] })

const volLabel = v => {
  const t = v.info?.cells[PL.title]
  if (v.key === '-') return t || 'ไม่ระบุเล่ม'
  return `เล่ม ${v.key}${t ? ': ' + t : ''}`
}
const { docs, hasVolume, hasChapter, loadDocList } = useManuscripts()
onMounted(() => loadDocList())
const vk = v => volumeKey(novel.value?.id, current.value.key, v.key)
const sk = computed(() => seasonKey(novel.value?.id, current.value.key))
const nk = computed(() => novelKey(novel.value?.id))
// ไฟล์ทั้งเรื่อง (ชื่อ "NV00 - …") — ซ่อนถ้าเป็นไฟล์เดียวกับที่ลิงก์ไว้ในซีซัน/เล่มแล้ว
const novelDocShown = computed(() => {
  const d = nk.value && docs[nk.value]
  return !!d && !Object.entries(docs).some(([k, x]) => k.startsWith(nk.value + '-') && x.id === d.id)
})
const chNum = c => { const m = (c.cells[PL.chapter] || '').match(/\d+/); return m ? Number(m[0]) : null }
const chAnchor = (v, c) => `c-${v.key}-${c.cells[PL.chapter]}`
// เล่มที่เปิดในสารบัญ (เริ่มที่เล่มแรกของซีซัน)
const openVol = ref('')
const mobileVolume = ref('')
const mobileChapter = ref('')
const selectedVolume = computed(() => current.value.volumes.find(v => v.key === mobileVolume.value))
const mobileChapters = computed(() => selectedVolume.value?.chapters || [])
watch(current, c => {
  openVol.value = c.volumes[0]?.key || ''
  mobileVolume.value = openVol.value
  mobileChapter.value = ''
}, { immediate: true })
function toggleVol (v) {
  const opening = openVol.value !== v.key
  openVol.value = opening ? v.key : ''
  if (opening) scrollTo(`v-${v.key}`)
}
const scrollTo = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

function jumpToSelection () {
  if (selectedVolume.value) scrollTo(mobileChapter.value || `v-${selectedVolume.value.key}`)
}
</script>

<style scoped lang="scss">
.novel-header { display: flex; align-items: flex-start; gap: clamp(12px, 3vw, 24px); }
.novel-heading { min-width: 0; max-width: 860px; overflow-wrap: anywhere; }
.novel-title { font-size: clamp(1.2rem, 4.5vw, 1.8rem); }
.novel-badges {
  display: flex; flex-wrap: wrap; gap: 4px;
  .q-badge { max-width: 100%; white-space: normal; overflow-wrap: anywhere; }
}
.mobile-toc {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px;
  .q-btn { grid-column: 1 / -1; min-height: 44px; }
  select {
    display: block; width: 100%; min-width: 0; min-height: 44px; padding: 8px;
    border: 1px solid var(--line); border-radius: 8px;
    background: var(--surface); color: var(--text); font: inherit; font-size: 16px;
    text-overflow: ellipsis;
  }
}
:global(.body--dark) .mobile-toc select { color-scheme: dark; }
.reading { max-width: 860px; line-height: 1.8; }
.vol-title {
  font-size: 1.25rem; font-weight: 600; padding-bottom: 6px; margin-bottom: 12px;
  border-bottom: 1px solid var(--line);
}
.chapter {
  padding: 14px 0 16px 0;
  border-bottom: 1px dashed var(--line);
  scroll-margin-top: 70px;
}
section { scroll-margin-top: 70px; }
.ch-num {
  min-width: 30px; height: 30px; border-radius: 8px; padding: 0 6px;
  display: flex; align-items: center; justify-content: center;
  border: 1px solid var(--line); color: var(--text-2); font-size: 13px;
}
.toc {
  position: sticky; top: 64px;
  max-height: calc(100vh - 84px); max-height: calc(100dvh - 84px);
  overflow-y: auto; overscroll-behavior: contain; padding-bottom: 24px;
  display: flex; flex-direction: column; font-size: 13.5px;
  a { cursor: pointer; padding: 3px 6px; border-radius: 6px; color: var(--text-2); }
  a:hover { background: var(--hover); color: var(--text); }
  .toc-vol { color: var(--text); font-weight: 600; margin-top: 6px; }
  .toc-ch { padding-left: 28px; }
  .toc-count { font-size: 11px; font-weight: 400; color: var(--text-2); margin-left: 6px; }
}
</style>

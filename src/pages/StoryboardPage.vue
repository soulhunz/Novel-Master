<template>
  <q-page padding>
    <!-- หัวหน้า -->
    <div class="row items-center q-mb-md q-col-gutter-sm">
      <div class="col-12 col-md">
        <div class="page-title row items-center no-wrap">
          <q-btn v-if="story" flat round dense icon="arrow_back" class="q-mr-sm" @click="openStory(null)">
            <q-tooltip>ทุกเรื่อง</q-tooltip>
          </q-btn>
          <q-icon :name="def.icon" :color="def.color" class="q-mr-sm" />
          <span v-if="!story">{{ def.label }} <span class="page-sub">· {{ def.en }} ({{ stories.length }} เรื่อง · {{ rows.length }} ซีน)</span></span>
          <span v-else class="ellipsis">{{ currentStory?.title || story }}
            <span class="page-sub">· {{ currentStory?.sub ? currentStory.sub + ' · ' : '' }}{{ currentStory?.volumes.length > 1 ? currentStory.volumes.length + ' เล่ม · ' : '' }}{{ currentStory?.scenes.length }} ซีน{{ currentStory?.lines ? ' · ' + currentStory.lines + ' บทพูด' : '' }}</span>
          </span>
        </div>
      </div>
      <div v-if="story" class="col-auto">
        <q-btn-toggle v-model="view" dense unelevated no-caps toggle-color="primary" :options="[
          { value: 'tree', icon: 'account_tree', slot: 't' },
          { value: 'cards', icon: 'grid_view', slot: 'c' }
        ]">
          <template #t><q-tooltip>Tree แนวนอน</q-tooltip></template>
          <template #c><q-tooltip>การ์ดแยกเล่ม</q-tooltip></template>
        </q-btn-toggle>
      </div>
      <div v-if="story && view === 'tree'" class="col-auto">
        <q-toggle v-model="detailed" dense label="รายละเอียด" class="q-mr-sm" />
        <q-btn flat dense no-caps icon="unfold_more" label="ขยาย" @click="expandAll" />
        <q-btn flat dense no-caps icon="unfold_less" label="ยุบ" @click="collapseAll" />
      </div>
      <div class="col-12 col-sm-6 col-md-3">
        <q-input v-model="search" dense outlined clearable :placeholder="story ? (view === 'tree' ? 'ค้นหาซีนในเรื่องนี้…' : 'ค้นหาซีนในเล่มนี้…') : 'ค้นหาซีน…'">
          <template #prepend><q-icon name="search" /></template>
        </q-input>
      </div>
    </div>

    <!-- กรองตามตัวละคร -->
    <div v-if="currentStory && charOptions.length" class="row items-center q-col-gutter-sm q-mb-md">
      <div class="col-12 col-sm-5 col-md-3">
        <q-select :model-value="charFilter" :options="charOptions" dense outlined clearable emit-value map-options
          label="ตัวละคร" @update:model-value="setChar">
          <template #prepend><q-icon name="person_search" /></template>
          <template #option="{ itemProps, opt }">
            <q-item v-bind="itemProps">
              <q-item-section>
                <q-item-label>{{ opt.label }}</q-item-label>
                <q-item-label caption>{{ opt.caption }}</q-item-label>
              </q-item-section>
            </q-item>
          </template>
        </q-select>
      </div>
      <div v-if="useWeb" class="col-12 col-sm-5 col-md-3">
        <q-select :model-value="reviewFilter" :options="REVIEW_OPTIONS" dense outlined clearable emit-value map-options
          label="ตัวกรองงานตรวจ" @update:model-value="setReview">
          <template #prepend><q-icon name="rule" /></template>
        </q-select>
      </div>
      <div v-if="charFilter" class="col row items-center q-gutter-sm">
        <span class="text-body2">แสดงเฉพาะซีนที่มี <b>{{ charFilter }}</b> <span class="text-grey">· {{ charStats }}</span></span>
        <q-btn v-if="charId" outline dense no-caps size="sm" color="clay" icon="person" :label="'โปรไฟล์ ' + charId" @click="openId(charId)" />
      </div>
    </div>

    <div v-if="!rows.length && state.loading" class="row q-col-gutter-md">
      <div v-for="n in 6" :key="n" class="col-12 col-sm-6 col-lg-4"><q-skeleton height="160px" /></div>
    </div>

    <!-- รายชื่อเรื่อง -->
    <div v-else-if="!story" class="row q-col-gutter-md">
      <div v-for="s in visibleStories" :key="s.key" class="col-12 col-sm-6 col-lg-4">
        <q-card flat bordered class="story-card cursor-pointer full-height" @click="openStory(s.key)">
          <q-card-section>
            <div class="row items-start no-wrap">
              <div class="col">
                <div class="text-h6 ellipsis-2-lines">{{ s.title }}</div>
                <div v-if="s.sub" class="text-caption text-grey">{{ s.sub }}</div>
              </div>
              <q-badge class="soft-badge" :label="(search ? s.matches + ' / ' : '') + s.scenes.length + ' ซีน'" />
            </div>
            <div class="text-caption text-grey q-mt-xs">
              <span v-if="s.volumes.length > 1 || s.volumes[0].no">{{ s.volumes.length }} เล่ม · </span>{{ s.chapterCount }} บท · {{ s.scenes.length }} ซีน<span v-if="s.lines"> · {{ s.lines }} บทพูด</span>
            </div>
            <div class="row q-gutter-xs q-mt-sm">
              <q-chip v-for="v in s.volumes.filter(x => x.no != null)" :key="v.key" dense size="sm" class="soft-badge" clickable
                @click.stop="openStory(s.key, v.key)">{{ v.label }} · {{ v.chapters.length }} บท</q-chip>
            </div>
            <div class="row items-center q-mt-sm q-gutter-xs">
              <q-chip v-for="t in s.status" :key="t" dense outline size="sm" color="plum">{{ t }}</q-chip>
            </div>
          </q-card-section>
        </q-card>
      </div>
      <div v-if="!visibleStories.length" class="col-12 text-center text-grey q-pa-xl">
        <q-icon name="search_off" size="48px" /><div>ไม่พบซีนที่ค้นหา</div>
      </div>
    </div>

    <!-- เรื่องที่เลือก: แท็บเล่ม → บท → ซีน -->
    <!-- Tree แนวนอน: เรื่อง → เล่ม → บท → ซีน (คลิกเล่ม/บทเพื่อขยาย-ยุบ) -->
    <div v-else-if="currentStory && view === 'tree'" class="ht-scroll">
      <div class="ht-item">
        <div class="ht-node ht-root">
          <q-icon :name="def.icon" size="20px" class="q-mr-sm" />
          <div>
            <div class="text-weight-medium">{{ currentStory.title }}</div>
            <div class="text-caption text-grey">{{ currentStory.volumes.length }} เล่ม · {{ currentStory.scenes.length }} ซีน</div>
          </div>
        </div>
        <div class="ht-children">
          <div v-for="v in treeVolumes" :key="v.key" class="ht-branch">
            <div class="ht-item">
              <div class="ht-node ht-vol" :class="{ open: isOpen('v' + v.key) }" @click="toggle('v' + v.key)">
                <div>
                  <div class="text-weight-medium">{{ v.label }}</div>
                  <div v-if="v.name" class="text-caption text-grey">{{ v.name }}</div>
                </div>
                <q-btn v-for="[lbl, u] in v.info?.docs || []" :key="u" flat round dense size="sm" color="clay" icon="description"
                  :href="u" target="_blank" rel="noopener" @click.stop><q-tooltip>{{ lbl }}</q-tooltip></q-btn>
                <q-badge class="soft-badge q-ml-sm" :label="v.chapters.length + ' บท · ' + v.count + ' ซีน'" />
                <q-icon :name="isOpen('v' + v.key) ? 'chevron_left' : 'chevron_right'" size="18px" class="q-ml-xs text-grey" />
              </div>
              <div v-if="isOpen('v' + v.key)" class="ht-children">
                <div v-for="ch in v.chapters" :key="ch.key" class="ht-branch">
                  <div class="ht-item">
                    <div class="ht-node ht-ch" :class="{ open: isOpen('c' + ch.key), detailed }" @click="toggle('c' + ch.key)">
                      <div class="col" style="min-width: 0">
                        <div :class="detailed ? 'text-weight-medium' : 'ellipsis text-weight-medium'">{{ ch.title }}</div>
                        <div class="text-caption text-grey">{{ ch.scenes.length }} ซีน<span v-if="detailed && ch.sub"> · {{ ch.sub }}</span></div>
                        <template v-if="detailed">
                          <div v-if="ch.speakers.length || ch.mentioned.length" class="char-chips">
                            <span v-for="n in ch.speakers" :key="'s' + n" class="char-chip" :class="{ active: n === charFilter }"
                              @click.stop="setChar(n === charFilter ? null : n)">{{ n }}</span>
                            <span v-for="n in ch.mentioned" :key="'m' + n" class="char-chip mention" :class="{ active: n === charFilter }"
                              @click.stop="setChar(n === charFilter ? null : n)">{{ n }}</span>
                          </div>
                          <div v-if="ch.moods.length" class="ht-meta clamp-3"><q-icon name="mood" size="14px" /> {{ ch.moods.join(' → ') }}</div>
                        </template>
                      </div>
                      <q-btn v-if="ch.doc" flat round dense size="sm" color="clay" icon="description" :href="ch.doc" target="_blank" rel="noopener" @click.stop>
                        <q-tooltip>ต้นฉบับ</q-tooltip>
                      </q-btn>
                      <q-icon :name="isOpen('c' + ch.key) ? 'chevron_left' : 'chevron_right'" size="18px" class="text-grey" />
                    </div>
                    <div v-if="isOpen('c' + ch.key)" class="ht-children">
                      <div v-for="sc in ch.scenes" :key="sc.row.id" class="ht-branch">
                        <div class="ht-item">
                        <div class="ht-node ht-scene" :data-scene="sc.row.id" :class="{ detailed, open: expanded.has('s' + sc.row.id) }" @click="toggle('s' + sc.row.id)">
                          <div class="row no-wrap items-center full-width">
                            <span class="scene-no scene-no--xs">{{ sc.no || '–' }}</span>
                            <div class="col q-ml-sm" style="min-width: 0">
                              <div class="ellipsis text-weight-medium">{{ sc.place }}</div>
                              <div class="text-caption text-grey ellipsis">{{ detailed ? [sc.time, sc.row.id].filter(Boolean).join(' · ') : (sc.time || sc.mood) }}</div>
                            </div>
                          </div>
                          <template v-if="detailed">
                            <div v-if="sc.visual" class="ht-text clamp-3"><q-icon name="visibility" size="14px" class="ht-ic" />{{ sc.visual }}</div>
                            <div v-if="sc.event && !sameStart(sc.event, sc.visual)" class="ht-text clamp-2"><q-icon name="event" size="14px" class="ht-ic" />{{ sc.event }}</div>
                            <div v-if="sc.speakers.length || sc.mentioned.length" class="char-chips">
                              <span v-for="n in sc.speakers" :key="'s' + n" class="char-chip" :class="{ active: n === charFilter }"
                                @click.stop="setChar(n === charFilter ? null : n)">{{ n }}<q-tooltip>ผู้พูด · กดเพื่อดูเฉพาะซีนของ {{ n }}</q-tooltip></span>
                              <span v-for="n in sc.mentioned" :key="'m' + n" class="char-chip mention" :class="{ active: n === charFilter }"
                                @click.stop="setChar(n === charFilter ? null : n)">{{ n }}<q-tooltip>{{ useWeb ? 'อยู่ในซีน (ไม่มีบทพูด)' : 'ถูกเอ่ยถึง' }} · กดเพื่อดูเฉพาะซีนของ {{ n }}</q-tooltip></span>
                            </div>
                            <div v-if="sc.mood" class="ht-meta ellipsis"><q-icon name="mood" size="14px" /> {{ sc.mood }}</div>
                            <div v-if="sc.dialogues.length || sc.dialogueStatus" class="ht-meta ellipsis">
                              <q-icon name="forum" size="14px" /> {{ sc.dialogues.length }} บทพูด
                              <span v-if="sc.dialogues.some(d => d.mustCheck)" class="text-warning"> · <q-icon name="report" size="14px" /> {{ sc.dialogueStatus || 'ต้องตรวจผู้พูด' }}</span>
                            </div>
                          </template>
                          <q-tooltip v-else-if="sc.visual" max-width="360px" anchor="center right" self="center left">{{ sc.visual }}</q-tooltip>
                          <q-icon :name="expanded.has('s' + sc.row.id) ? 'chevron_left' : 'chevron_right'" size="18px" class="ht-scene__chev text-grey" />
                        </div>
                        <!-- แตกข้อมูลของซีนออกไปทางขวา (กดต่อได้เรื่อยๆ) -->
                        <div v-if="expanded.has('s' + sc.row.id)" class="ht-children">
                          <StoryTreeNode v-for="n in sceneNodes(sc)" :key="n.key" :node="n" />
                        </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div v-if="!treeVolumes.length" class="text-center text-grey q-pa-xl">
        <q-icon name="search_off" size="48px" /><div>ไม่พบซีน</div>
      </div>
    </div>

    <template v-else-if="currentStory">
      <q-tabs v-if="currentStory.volumes.length > 1" :model-value="currentVol?.key" dense no-caps inline-label align="left"
        outside-arrows mobile-arrows active-color="clay" indicator-color="clay" class="vol-tabs q-mb-md"
        @update:model-value="openVol">
        <q-tab v-for="v in currentStory.volumes" :key="v.key" :name="v.key" :label="v.label">
          <q-badge class="soft-badge q-ml-xs" :label="search ? v.scenes.filter(match).length : v.scenes.length" />
        </q-tab>
      </q-tabs>

      <div v-for="ch in visibleChapters" :key="ch.key" class="q-mb-lg">
        <div class="chapter-head row items-center no-wrap q-mb-sm">
          <div class="col">
            <div class="text-subtitle1 text-weight-medium">{{ ch.title }}</div>
            <div v-if="ch.sub" class="text-caption text-grey">{{ ch.sub }}</div>
          </div>
          <span class="text-caption text-grey q-mr-sm">{{ ch.scenes.length }} ซีน</span>
          <q-btn v-if="ch.doc" flat dense no-caps color="clay" icon="description" label="ต้นฉบับ" :href="ch.doc" target="_blank" rel="noopener" />
        </div>
        <div class="row q-col-gutter-md">
          <div v-for="sc in ch.scenes" :key="sc.row.id" class="col-12 col-sm-6 col-lg-3">
            <q-card flat bordered class="scene-card cursor-pointer full-height" @click="openScene(sc.row.id)">
              <q-card-section class="row no-wrap items-start q-pb-sm">
                <div class="scene-no">{{ sc.no || '–' }}</div>
                <div class="col q-ml-md">
                  <div class="text-subtitle2 text-weight-medium ellipsis-2-lines">{{ sc.place }}</div>
                  <div class="text-caption text-grey">{{ sc.time }}<span v-if="sc.time"> · </span>{{ sc.row.id }}</div>
                </div>
              </q-card-section>
              <q-card-section class="q-pt-none">
                <div class="text-body2 clamp-3">{{ sc.visual }}</div>
                <div v-if="sc.mood" class="q-mt-sm">
                  <q-chip dense size="sm" icon="mood" class="soft-badge chip-wrap q-ml-none">{{ sc.mood }}</q-chip>
                </div>
                <div v-if="sc.speakers.length || sc.mentioned.length" class="char-chips">
                  <span v-for="n in sc.speakers" :key="'s' + n" class="char-chip" :class="{ active: n === charFilter }"
                    @click.stop="setChar(n === charFilter ? null : n)">{{ n }}</span>
                  <span v-for="n in sc.mentioned" :key="'m' + n" class="char-chip mention" :class="{ active: n === charFilter }"
                    @click.stop="setChar(n === charFilter ? null : n)">{{ n }}</span>
                </div>
              </q-card-section>
            </q-card>
          </div>
        </div>
      </div>
      <div v-if="!visibleChapters.length" class="text-center text-grey q-pa-xl">
        <q-icon name="search_off" size="48px" /><div>ไม่พบซีน</div>
      </div>
    </template>

    <!-- รายละเอียดซีน (เลื่อนซีนก่อน/ถัดไปได้ ด้วยปุ่มหรือปุ่มลูกศร ← →) -->
    <q-dialog v-model="sceneOpen" :maximized="$q.screen.lt.sm" no-route-dismiss>
      <q-card v-if="scene" class="scene-dialog">
        <q-card-section class="row items-center no-wrap q-gutter-sm" style="border-bottom: 1px solid var(--line)">
          <div class="scene-no scene-no--sm">{{ scene.no || '–' }}</div>
          <div class="col">
            <div class="field-label">{{ [scene.storyTitle, scene.volLabel, scene.chapterTitle].filter(Boolean).join(' · ') }} · {{ scene.row.id }}</div>
            <div class="text-h6 ellipsis-2-lines">{{ scene.place }}<span v-if="scene.time" class="text-grey"> · {{ scene.time }}</span></div>
          </div>
          <q-btn flat round dense icon="close" v-close-popup />
        </q-card-section>

        <q-card-section class="scroll" style="max-height: 70vh">
          <div v-for="f in sceneFields" :key="f.i" class="scene-field">
            <div class="field-label row items-center"><q-icon :name="f.icon" size="16px" class="q-mr-xs" />{{ f.label }}</div>
            <div class="text-body1">
              <LinkedText :text="f.text" />
              <div v-if="f.links.length" class="row q-gutter-sm q-mt-xs">
                <q-btn v-for="l in f.links" :key="l.url" outline dense no-caps color="clay" icon="open_in_new" :label="l.label"
                  :href="l.url" target="_blank" rel="noopener" class="q-px-sm" />
              </div>
            </div>
          </div>
          <!-- บทสนทนาแยกแถว: ผู้พูดหนึ่งคนต่อหนึ่งบรรทัด -->
          <div v-if="scene.dialogues.length" class="scene-field">
            <div class="field-label row items-center"><q-icon name="forum" size="16px" class="q-mr-xs" />บทสนทนา ({{ scene.dialogues.length }})</div>
            <div v-for="d in scene.dialogues" :key="d.id" class="dlg-line">
              <span class="dlg-who">{{ d.speaker }}<q-icon v-if="d.unsure" :name="d.mustCheck ? 'report' : 'help_outline'" size="14px" class="q-ml-xs text-warning"><q-tooltip>{{ d.conf }}</q-tooltip></q-icon></span>
              <span>“{{ d.text }}”<span v-if="d.quote" class="text-caption text-grey"> · คำในอัญประกาศ</span></span>
            </div>
          </div>
        </q-card-section>

        <q-card-actions align="between" style="border-top: 1px solid var(--line)">
          <q-btn flat no-caps icon="chevron_left" :label="prevScene ? sceneLabel(prevScene) : 'ซีนก่อนหน้า'"
            :disable="!prevScene" @click="step(-1)" />
          <span class="text-caption text-grey">{{ sceneIndex + 1 }} / {{ navScenes.length }}</span>
          <q-btn flat no-caps icon-right="chevron_right" :label="nextScene ? sceneLabel(nextScene) : 'ซีนถัดไป'"
            :disable="!nextScene" @click="step(1)" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { SHEETS } from '@/config/sheets'
import { useNovelData } from '@/composables/useNovelData'
import LinkedText from '@/components/LinkedText.vue'
import StoryTreeNode from '@/components/StoryTreeNode.vue'
import { useDetail } from '@/composables/useDetail'
import { ID_PATTERN } from '@/config/sheets'
import { shortName } from '@/utils/names'

const props = defineProps({ sheetKey: { type: String, default: 'draftStoryboards' } })
const $q = useQuasar()
const route = useRoute()
const router = useRouter()
const { state, tables, idIndex } = useNovelData()
const { openId } = useDetail()

const def = computed(() => SHEETS[props.sheetKey])
const table = computed(() => tables.value[props.sheetKey] || { headers: [], rows: [] })
const headers = computed(() => table.value.headers)
const sbRows = computed(() => table.value.rows)
const storyCol = computed(() => def.value.groupCol ?? 1)
const sceneCol = computed(() => def.value.titleCol ?? 2)

// แหล่งข้อมูลหลักตามคู่มือ Draft_Web_Display_Guide: Draft_Web_Scenes + Draft_Scene_Dialogues
// (ถ้ายังไม่มีสองแท็บนี้ ใช้ Draft_Storyboards แบบเดิม)
const webScenes = computed(() => tables.value.webScenes || { headers: [], rows: [] })
const webDialogues = computed(() => tables.value.sceneDialogues || { headers: [], rows: [] })
const useWeb = computed(() => webScenes.value.rows.length > 0)
const rows = computed(() => useWeb.value ? webScenes.value.rows : sbRows.value)

// คอลัมน์ตามชื่อหัว (ไม่ผูกกับลำดับคอลัมน์)
const colOf = re => headers.value.findIndex(h => re.test(h.full || h.th))
const cols = computed(() => ({
  visual: colOf(/ผู้ชมเห็น|ภาพ/),
  chars: colOf(/ตัวละคร|ผู้พูด/),
  event: colOf(/เหตุการณ์ที่เกิด|ผลลัพธ์/),
  mood: colOf(/อารมณ์/),
  status: colOf(/สถานะ|ต้นฉบับ/)
}))
const URL_RE = /https?:\/\/\S+/g
const splitParts = v => (v || '').split(/\s*\|\s*/).map(s => s.trim()).filter(Boolean)
const num = (s, re) => { const m = (s || '').match(re); return m ? Number(m[1]) : null }
const toNum = v => { const n = Number(String(v ?? '').trim()); return Number.isFinite(n) && String(v ?? '').trim() !== '' ? n : null }

// ชื่อหัวคอลัมน์ภาษาไทยของ Draft_Web_Scenes (ชื่อในชีตเป็นภาษาอังกฤษ)
const WEB_LABELS = {
  location_time: 'สถานที่ / เวลา',
  visual_direction: 'ภาพที่ผู้ชมเห็น',
  events_result: 'เหตุการณ์ที่เกิดขึ้น / ผลลัพธ์',
  characters: 'ตัวละครในซีน',
  audio_cues: 'เสียงนำ / บทสนทนาหลัก',
  scene_purpose: 'จุดประสงค์ของซีน',
  revealed_or_hidden: 'ข้อมูลที่เปิดเผย / ยังซ่อน',
  transition: 'สไตล์การตัดภาพ',
  dialogue_status: 'สถานะบทสนทนา',
  needs_to_add: 'ควรเพิ่มหรือทบทวน',
  editorial_note: 'หมายเหตุบรรณาธิการ',
  draft_status: 'สถานะ Canon',
  source_doc_url: 'ต้นฉบับ'
}
const WEB_SKIP = new Set(['scene_id', 'story_id', 'volume_no', 'chapter_no', 'scene_order', 'scene_title', 'dialogue_count'])

// "01 | สถานที่ | เวลา" หรือ "บทที่ 2: ชื่อบท | ซีน 1/4 (ต้นบท)" → ชื่อบท / เลขซีน / ชื่อซีน / เวลา
function parseSceneTitle (v) {
  let parts = splitParts(v)
  let chapterTitle = ''
  if (/^บทที่\s*\d+/.test(parts[0] || '')) { chapterTitle = parts[0]; parts = parts.slice(1) }
  let no = ''
  let place = ''
  let time = ''
  if (/^\d+[a-z]?$/i.test(parts[0] || '')) {
    no = parts[0]; place = parts[1] || ''; time = parts.slice(2).join(' · ')
  } else {
    const m = (parts[0] || '').match(/^ซีน\s*(\d+)(?:\s*\/\s*\d+)?\s*(?:\((.*)\))?\s*(.*)$/)
    if (m) { no = m[1]; place = (m[2] || m[3] || '').trim(); time = parts.slice(1).join(' · ') } else { place = parts.join(' · ') }
  }
  return { chapterTitle, no, place, time }
}

// บทสนทนาแยกแถว → map ตาม scene_id เรียงตาม line_no (แปลงเป็นตัวเลขก่อนเรียง)
const dialoguesByScene = computed(() => {
  const t = webDialogues.value
  const ix = name => t.headers.findIndex(h => (h.full || h.th) === name)
  const c = {
    id: 0, scene: ix('scene_id'), no: ix('line_no'), speaker: ix('speaker'), text: ix('dialogue_text'),
    ctx: ix('context_or_action'), para: ix('source_paragraph_no'), conf: ix('speaker_confidence'), type: ix('line_type'), url: ix('source_doc_url')
  }
  const map = new Map()
  for (const r of t.rows) {
    const x = r.cells
    const conf = x[c.conf] || ''
    const type = x[c.type] || ''
    const d = {
      id: r.id, no: toNum(x[c.no]) ?? 0, speaker: (x[c.speaker] || '').trim() || 'ไม่ระบุผู้พูด', text: x[c.text] || '',
      ctx: x[c.ctx] || '', para: x[c.para] || '', conf, type, url: x[c.url] || '',
      unsure: /ต้องตรวจ|ตรวจทาน|อนุมาน/.test(conf),
      mustCheck: /ต้องตรวจ/.test(conf),
      quote: /อัญประกาศ/.test(type)
    }
    const k = x[c.scene]
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(d)
  }
  for (const list of map.values()) list.sort((a, b) => a.no - b.no)
  return map
})

// ชื่อเรื่องจากรหัส: Novels → Draft_Novel_Index (รวมรหัสเก่า เช่น S01 = Story 2 ลูเซี่ยน)
function storyInfo (id) {
  const nov = tables.value.novels?.rows.find(r => r.id === id)
  if (nov) return { title: nov.cells[SHEETS.novels?.titleCol ?? 1] || id, sub: id }
  const idx = tables.value.draftNovelIndex?.rows || []
  const hit = idx.find(r => (r.cells[1] || '').split(/\s/)[0] === id) || idx.find(r => new RegExp(`\\b${id}-`).test(r.cells[5] || ''))
  if (hit) return { title: hit.cells[2] || id, sub: `${id} · ${hit.cells[0]}${hit.cells[1] && !hit.cells[1].startsWith(id) ? ' · ' + hit.cells[1] : ''}` }
  return { title: id, sub: '' }
}
// ชื่อเล่มและลิงก์ของเรื่องเรน (Draft_Ren_Cinematic_Index)
function volumeInfo (storyId, vol) {
  if (storyId !== 'NV01') return null
  const r = tables.value.draftRenIndex?.rows.find(x => toNum(x.cells[0]) === vol)
  if (!r) return null
  return { name: r.cells[1], docs: [['ฉบับจัดซีน', r.cells[3]], ['ต้นฉบับอ้างอิง', r.cells[4]]].filter(([, u]) => /^https?:/.test(u || '')), note: r.cells[5] }
}

const allScenes = computed(() => useWeb.value ? webSceneList.value : sbSceneList.value)

const webSceneList = computed(() => {
  const t = webScenes.value
  const ix = name => t.headers.findIndex(h => (h.full || h.th) === name)
  const heads = t.headers.map(h => {
    const k = h.full || h.th
    return WEB_SKIP.has(k) ? null : { th: WEB_LABELS[k] || k, en: '', full: WEB_LABELS[k] || k, key: k }
  })
  const sb = new Map(sbRows.value.map(r => [r.id, r]))
  return t.rows.map(row => {
    const c = row.cells
    const g = k => (c[ix(k)] || '').trim()
    const t2 = parseSceneTitle(g('scene_title'))
    const storyId = g('story_id') || 'ไม่ระบุเรื่อง'
    const vol = toNum(g('volume_no'))
    const chap = toNum(g('chapter_no'))
    const order = toNum(g('scene_order'))
    const dialogues = dialoguesByScene.value.get(row.id) || []
    const inScene = charsOf(g('characters')).speakers
    const speakers = [...new Set(dialogues.filter(d => !d.quote).map(d => d.speaker))]
    // อารมณ์ไม่มีใน Draft_Web_Scenes → ใช้จาก Draft_Storyboards รหัสเดียวกัน
    const sbr = sb.get(row.id)
    const mood = sbr ? (sbr.cells[cols.value.mood] || '') : ''
    const hs = heads.slice()
    const cells = heads.map((h, i) => h ? c[i] : '')
    if (mood) { hs.push({ th: 'อารมณ์ที่ต้องการ', en: '', full: 'อารมณ์ที่ต้องการ', key: 'mood' }); cells.push(mood) }
    return {
      row, storyKey: storyId, vol, chap, order,
      no: t2.no || (order != null ? String(order) : ''),
      place: t2.place || row.id, time: t2.time,
      chapterTitle: t2.chapterTitle || (chap != null ? `บทที่ ${chap}` : ''),
      chapterSub: '',
      visual: g('visual_direction'), event: g('events_result'), mood,
      speakers, mentioned: inScene.filter(n => !speakers.includes(n)),
      dialogues, heads: hs, cells,
      needs: g('needs_to_add'), dialogueStatus: g('dialogue_status'),
      doc: g('source_doc_url'), status: g('draft_status') ? [g('draft_status')] : [],
      searchText: (c.join(' ') + ' ' + dialogues.map(d => d.speaker + ' ' + d.text).join(' ')).toLowerCase()
    }
  })
})

// แบบเดิม: Draft_Storyboards
// - "เรื่อง / บท": "NV01 เรน | SS1 เล่ม 1 บท 2" → เรื่อง = ส่วนแรก, เล่ม/บท จากส่วนที่เหลือ (หรือจากรหัส ...-V1-C02-...)
const sbSceneList = computed(() => sbRows.value.map(row => {
  const c = row.cells
  const sp = splitParts(c[storyCol.value])
  const rest = sp.slice(1).join(' ')
  const vol = num(rest, /เล่ม\s*(\d+)/) ?? num(row.id, /-V(\d+)/i)
  const chap = num(rest, /บท(?:ที่)?\s*(\d+)/) ?? num(row.id, /-C(\d+)/i)
  const t2 = parseSceneTitle(c[sceneCol.value])
  const statusCell = c[cols.value.status] || ''
  const keep = headers.value.map((h, i) => (i !== 0 && i !== storyCol.value && i !== sceneCol.value) ? h : null)
  return {
    row, storyKey: sp[0] || 'ไม่ระบุเรื่อง', vol, chap, order: null,
    no: t2.no, place: t2.place || c[cols.value.mood] || row.id, time: t2.time,
    chapterTitle: t2.chapterTitle || (chap != null ? `บทที่ ${chap}` : (sp.slice(1).join(' · ') || '')),
    chapterSub: sp.slice(1).join(' · '),
    visual: c[cols.value.visual] || '', event: c[cols.value.event] || '', mood: c[cols.value.mood] || '',
    ...charsOf(c[cols.value.chars]),
    dialogues: [], heads: keep, cells: c, needs: '', dialogueStatus: '',
    doc: statusCell.match(URL_RE)?.[0] || '',
    status: [splitParts(statusCell.replace(URL_RE, ''))[0]].filter(Boolean),
    searchText: c.join(' ').toLowerCase()
  }
}))

// ช่องตัวละคร → { speakers: [...], mentioned: [...] }
// "ผู้พูด: บาร์น, เรน (ขึ้นบรรทัดใหม่) เอ่ยถึง: มีน่า, มอริส" หรือแบบเดิม "เรน / บาร์น" (= ผู้พูด)
function charsOf (v) {
  const t = (v || '').trim()
  const list = s => (s || '').split(/\s*[,/、]\s*/).map(x => x.trim()).filter(x => x && !/^[-–—]$|^ไม่มี/.test(x))
  if (!t) return { speakers: [], mentioned: [] }
  const sp = t.match(/ผู้พูด\s*[:：]\s*([^\n]*)/)
  const me = t.match(/เอ่ยถึง\s*[:：]\s*([^\n]*)/)
  const speakers = sp || me ? list(sp?.[1]) : list(t.split('\n')[0])
  const mentioned = list(me?.[1]).filter(n => !speakers.includes(n))
  return { speakers, mentioned }
}
const sceneLabel = s => 'ซีน ' + (s.no || s.row.id)
// เหตุการณ์ที่ขึ้นต้นเหมือนภาพที่เห็น = ข้อความซ้ำ ไม่ต้องแสดงสองครั้ง
const sameStart = (a, b) => !!b && a.slice(0, 40) === b.slice(0, 40)
const docOf = scenes => scenes.map(s => s.doc).find(Boolean) || ''
const byNum = (a, b) => (Number(a[0]) || 0) - (Number(b[0]) || 0)

// เรื่อง → เล่ม → บท → ซีน (เรียงตามเลข)
const stories = computed(() => {
  const map = new Map()
  for (const sc of allScenes.value) {
    if (!map.has(sc.storyKey)) map.set(sc.storyKey, [])
    map.get(sc.storyKey).push(sc)
  }
  return [...map].map(([key, scenes]) => {
    const vmap = new Map()
    for (const sc of scenes) {
      const vk = sc.vol != null ? String(sc.vol) : '-'
      if (!vmap.has(vk)) vmap.set(vk, [])
      vmap.get(vk).push(sc)
    }
    const volumes = [...vmap].sort(byNum).map(([vk, vs]) => {
      const cmap = new Map()
      for (const sc of vs) {
        const ck = sc.chap != null ? String(sc.chap) : sc.chapterSub || '-'
        if (!cmap.has(ck)) cmap.set(ck, [])
        cmap.get(ck).push(sc)
      }
      const chapters = [...cmap].sort(byNum).map(([ck, cs]) => {
        if (cs.every(x => x.order != null)) cs = [...cs].sort((a, b) => a.order - b.order)
        return {
          key: vk + '|' + ck,
          title: cs[0].chapterTitle || 'ไม่ระบุบท',
          sub: cs[0].chapterSub,
          doc: docOf(cs),
          speakers: [...new Set(cs.flatMap(x => x.speakers))],
          mentioned: [...new Set(cs.flatMap(x => x.mentioned))].filter(n => !cs.some(x => x.speakers.includes(n))),
          moods: cs.map(x => x.mood).filter(Boolean),
          lines: cs.reduce((a, x) => a + x.dialogues.length, 0),
          scenes: cs
        }
      })
      const no = vk !== '-' ? Number(vk) : null
      const info = no != null ? volumeInfo(key, no) : null
      return {
        key: vk, no, info,
        label: no != null ? `เล่ม ${vk}` : 'ไม่ระบุเล่ม',
        name: info?.name || '',
        chapters, scenes: chapters.flatMap(c => c.scenes)
      }
    })
    const info = useWeb.value ? storyInfo(key) : { title: key, sub: '' }
    return {
      key, title: info.title, sub: info.sub, volumes,
      status: [...new Set(scenes.flatMap(s => s.status))],
      scenes: volumes.flatMap(v => v.scenes),
      lines: scenes.reduce((a, s) => a + s.dialogues.length, 0),
      chapterCount: volumes.reduce((a, v) => a + v.chapters.length, 0)
    }
  })
})

const search = ref('')
// กรองตามตัวละคร (?char=ชื่อ) — ซีนที่ตัวละครนี้พูดหรือถูกเอ่ยถึง
const charFilter = computed(() => route.query.char || null)
function setChar (name) { router.replace({ query: { ...route.query, char: name || undefined } }) }
// ตัวกรองงานตรวจ (?review=...) ตามคู่มือ: ผู้พูดไม่ชัด / ยังไม่มีบทสนทนา / คำในอัญประกาศ / มีข้อเสนอให้เพิ่ม
const REVIEW_OPTIONS = [
  { value: 'unsure', label: 'มีบรรทัดที่ต้องตรวจผู้พูด', test: sc => sc.dialogues.some(d => d.mustCheck) },
  { value: 'inferred', label: 'มีผู้พูดที่อนุมาน / ตรวจทาน', test: sc => sc.dialogues.some(d => d.unsure) },
  { value: 'quote', label: 'มีคำในอัญประกาศที่ต้องแยก', test: sc => sc.dialogues.some(d => d.quote) },
  { value: 'nodialogue', label: 'ยังไม่มีบทสนทนา', test: sc => !sc.dialogues.length },
  { value: 'needs', label: 'มีข้อเสนอให้เพิ่มหรือทบทวน', test: sc => !!sc.needs }
]
const reviewFilter = computed(() => route.query.review || null)
function setReview (v) { router.replace({ query: { ...route.query, review: v || undefined } }) }
const match = sc => {
  const s = (search.value || '').toLowerCase()
  if (charFilter.value && !sc.speakers.includes(charFilter.value) && !sc.mentioned.includes(charFilter.value)) return false
  if (reviewFilter.value && !REVIEW_OPTIONS.find(o => o.value === reviewFilter.value)?.test(sc)) return false
  return !s || sc.searchText.includes(s)
}
const filtering = computed(() => !!search.value || !!charFilter.value || !!reviewFilter.value)

// รายชื่อตัวละครในเรื่องที่เปิด เรียงตามจำนวนซีน (พูด + ถูกเอ่ยถึง)
const charOptions = computed(() => {
  const count = new Map()
  for (const sc of currentStory.value?.scenes || []) {
    for (const n of sc.speakers) { const c = count.get(n) || { s: 0, m: 0 }; c.s++; count.set(n, c) }
    for (const n of sc.mentioned) { const c = count.get(n) || { s: 0, m: 0 }; c.m++; count.set(n, c) }
  }
  return [...count].sort((a, b) => (b[1].s + b[1].m) - (a[1].s + a[1].m))
    .map(([name, c]) => ({ label: name, value: name, caption: `พูด ${c.s} ซีน${c.m ? ` · ถูกเอ่ยถึง ${c.m} ซีน` : ''}` }))
})
const charStats = computed(() => charOptions.value.find(o => o.value === charFilter.value)?.caption || '')

// จับชื่อกับแท็บ Characters (ชื่อขึ้นต้นตรงกัน) → ปุ่มเปิดโปรไฟล์ตัวละคร
function characterIdOf (name) {
  const t = tables.value.characters
  if (!name || !t) return null
  const col = SHEETS.characters.titleCol ?? 1
  const hits = t.rows.filter(r => {
    const title = (r.cells[col] || '').trim()
    return title === name || title.startsWith(name + ' ') || title.startsWith(name + '(') || title.includes(' ' + name + ' ')
  })
  return hits.length === 1 ? hits[0].id : null
}
const charId = computed(() => characterIdOf(charFilter.value))
const visibleStories = computed(() => stories.value
  .map(s => ({ ...s, matches: s.scenes.filter(match).length }))
  .filter(s => !search.value || s.matches))

// เรื่อง/เล่มที่เลือก อยู่ใน URL (?story=...&vol=...) → กดย้อนกลับของเบราว์เซอร์ได้
const story = computed(() => route.query.story || null)
const currentStory = computed(() => stories.value.find(s => s.key === story.value))
const currentVol = computed(() => {
  const vs = currentStory.value?.volumes || []
  return vs.find(v => v.key === route.query.vol) || vs[0]
})
const visibleChapters = computed(() => (currentVol.value?.chapters || [])
  .map(ch => ({ ...ch, scenes: ch.scenes.filter(match) }))
  .filter(ch => ch.scenes.length))
function openStory (key, vol) {
  router.push({ query: key ? { story: key, ...(vol ? { vol } : {}) } : {} })
}
function openVol (vol) { router.replace({ query: { story: story.value, vol } }) }

// ซีนที่เปิดดู (?scene=ID) — เลื่อนก่อน/ถัดไปภายในเล่มเดียวกัน
const navScenes = computed(() => currentVol.value?.scenes || [])
const sceneIndex = computed(() => navScenes.value.findIndex(s => s.row.id === route.query.scene))
const scene = computed(() => navScenes.value[sceneIndex.value])
const prevScene = computed(() => navScenes.value[sceneIndex.value - 1])
const nextScene = computed(() => navScenes.value[sceneIndex.value + 1])
const sceneOpen = computed({
  get: () => !!route.query.scene && !!scene.value,
  set: v => { if (!v) router.replace({ query: { ...route.query, scene: undefined } }) }
})
function openScene (id, vol) { router.push({ query: { ...route.query, vol: vol ?? currentVol.value?.key, scene: id } }) }

// มุมมอง: tree (ค่าเริ่มต้น) / cards
const VIEW_KEY = 'novel-master:storyboard-view'
const view = ref((() => { try { return localStorage.getItem(VIEW_KEY) || 'tree' } catch { return 'tree' } })())
watch(view, v => { try { localStorage.setItem(VIEW_KEY, v) } catch { /* ignore */ } })

// โหนดที่ขยายอยู่ ('v' + เล่ม / 'c' + บท) — เริ่มต้นเปิดรายชื่อบทของเล่มแรก
const expanded = ref(new Set())
const isOpen = k => filtering.value || expanded.value.has(k)
function toggle (k) {
  const next = new Set(expanded.value)
  next.has(k) ? next.delete(k) : next.add(k)
  expanded.value = next
}
function expandAll () {
  const keys = currentStory.value?.volumes.flatMap(v => ['v' + v.key, ...v.chapters.map(c => 'c' + c.key)]) || []
  expanded.value = new Set(keys)
}
function collapseAll () { expanded.value = new Set() }
const DETAIL_KEY = 'novel-master:storyboard-detail'
const detailed = ref((() => { try { return localStorage.getItem(DETAIL_KEY) !== '0' } catch { return true } })())
watch(detailed, v => { try { localStorage.setItem(DETAIL_KEY, v ? '1' : '0') } catch { /* ignore */ } })
let focusKeys = null
watch(() => currentStory.value?.key, () => {
  const v = currentVol.value
  expanded.value = focusKeys || new Set(v ? ['v' + v.key] : [])
  focusKeys = null
}, { immediate: true })
// ?focus=รหัสซีน → เปิดเรื่อง/เล่ม/บท และแตกซีนนั้นใน Tree
watch([() => route.query.focus, stories], ([id]) => {
  if (!id) return
  for (const s of stories.value) {
    for (const v of s.volumes) {
      const ch = v.chapters.find(c => c.scenes.some(x => x.row.id === id))
      if (!ch) continue
      view.value = 'tree'
      focusKeys = new Set(['v' + v.key, 'c' + ch.key, 's' + id])
      router.replace({ query: { story: s.key, vol: v.key } }).then(() => {
        expanded.value = new Set(['v' + v.key, 'c' + ch.key, 's' + id])
        setTimeout(() => document.querySelector(`[data-scene="${id}"]`)?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }), 150)
      })
      return
    }
  }
}, { immediate: true })

const treeVolumes = computed(() => (currentStory.value?.volumes || [])
  .map(v => {
    const chapters = v.chapters.map(ch => ({ ...ch, scenes: ch.scenes.filter(match) })).filter(ch => ch.scenes.length)
    return { ...v, chapters, count: chapters.reduce((a, c) => a + c.scenes.length, 0) }
  })
  .filter(v => v.chapters.length))
function step (d) {
  const s = navScenes.value[sceneIndex.value + d]
  if (s) router.replace({ query: { ...route.query, scene: s.row.id } })
}

const ICONS = [
  [/ตัดภาพ|กล้อง/, 'movie'], [/ผู้ชมเห็น|ภาพ/, 'visibility'], [/บทสนทนาสำคัญ/, 'format_quote'],
  [/เสียง|บทสนทนา/, 'record_voice_over'], [/ตัวละคร|ผู้พูด/, 'groups'], [/อารมณ์/, 'mood'],
  [/เปิดเผย|ซ่อน/, 'visibility_off'], [/เหตุการณ์|ผลลัพธ์/, 'event'], [/จุดประสงค์/, 'track_changes'],
  [/ทบทวน|หมายเหตุ/, 'rate_review'], [/สถานะบทสนทนา/, 'fact_check'], [/เหตุ|ส่งไม้/, 'east'], [/สถานะ|ต้นฉบับ/, 'flag']
]
const sceneFields = computed(() => {
  if (!scene.value) return []
  const c = scene.value.cells
  return scene.value.heads.map((h, i) => ({ h, i, v: (c[i] || '').trim() }))
    .filter(f => f.h && f.v)
    .map(f => {
      // "ฉบับจัดซีน: https://... | ต้นฉบับอ้างอิง: https://..." → ปุ่มลิงก์ตามชื่อที่เขียนไว้หน้าลิงก์
      const links = []
      const texts = []
      for (const seg of f.v.split(/\s*\|\s*/)) {
        const urls = seg.match(URL_RE)
        if (!urls) { if (seg.trim()) texts.push(seg.trim()); continue }
        const label = seg.replace(URL_RE, '').replace(/[:：\s]+$/, '').trim()
        urls.forEach((url, k) => links.push({ url, label: (label || 'เปิดเอกสาร') + (urls.length > 1 ? ` ${k + 1}` : '') }))
      }
      const name = f.h.full || f.h.th
      return {
        i: f.i, label: f.h.th + (f.h.en ? ' · ' + f.h.en : ''), links,
        text: texts.join(' · '),
        icon: ICONS.find(([re]) => re.test(name))?.[1] || 'notes'
      }
    })
})

watch(() => props.sheetKey, () => { search.value = '' })

// ---- Tree ข้อมูลแตกได้ไม่จำกัดชั้น (ซีน → ช่องข้อมูล → ทีละส่วน → รหัส/ตัวละครที่อ้างถึง → ช่องข้อมูลของรายการนั้น → …) ----
const fieldIcon = name => ICONS.find(([re]) => re.test(name))?.[1] || 'notes'

// แยกข้อความเป็นส่วนๆ ตามลำดับ: บรรทัด → "→" → " / " → ";" → "|"
function splitText (v) {
  const t = (v || '').trim()
  for (const re of [/\n+/, /\s*→\s*/, /\s+\/\s+/, /\s*;\s*/, /\s*\|\s*/]) {
    const parts = t.split(re).map(s => s.trim()).filter(Boolean)
    if (parts.length > 1) return parts
  }
  return [t]
}

// บทสนทนา "บาร์น: “แม่ฉัน!”" → จัดกลุ่มตามผู้พูด [[ชื่อ, [ประโยค...]], ...]
const LINE_RE = /^([^:：“"”\n]{1,40}?)\s*[:：]\s*(.+)$/
function dialogueGroups (v) {
  const lines = splitText(v)
  const parsed = lines.map(l => {
    const m = l.match(LINE_RE)
    return m ? { who: /ผู้พูดไม่ชัด/.test(m[1]) ? 'ไม่ระบุผู้พูด' : m[1].trim(), line: m[2].trim() } : null
  })
  if (parsed.filter(Boolean).length < Math.max(1, lines.length / 2)) return null
  const map = new Map()
  parsed.forEach((p, i) => {
    const who = p?.who || 'อื่นๆ'
    if (!map.has(who)) map.set(who, [])
    map.get(who).push(p ? p.line : lines[i])
  })
  return [...map]
}

function idsIn (text) {
  const re = new RegExp(ID_PATTERN.source, 'g')
  const out = []
  let m
  while ((m = re.exec(text || ''))) if (idIndex.value.has(m[0]) && !out.includes(m[0])) out.push(m[0])
  return out
}

// ข้อความหนึ่งส่วน: ลิงก์ → ปุ่มเปิด ; แยกย่อยได้อีก → ลูก ; มีรหัสอ้างอิง → ลูกเป็นรายการนั้น
function partNode (t, path, key, extra = {}) {
  const sub = splitText(t)
  const url = sub.length === 1 ? t.match(URL_RE)?.[0] : null
  const text = sub.length === 1 ? t.replace(URL_RE, '').replace(/[:：|\s]+$/, '').trim() : t.replace(URL_RE, '').replace(/\s*\|\s*/g, ' | ').trim()
  if (url) return { key: 'p:' + key, kind: 'link', icon: 'description', text: text || 'เปิดเอกสาร', ...extra, url }
  const ids = idsIn(t).filter(id => !path.includes(id))
  return {
    key: 'p:' + key, kind: 'part', text, ...extra,
    count: sub.length > 1 ? sub.length : 0,
    hasChildren: sub.length > 1 || ids.length > 0,
    children: () => [
      ...(sub.length > 1 ? sub.map((s, k) => partNode(s, path, key + '.' + k)) : []),
      ...ids.map(id => entityNode(id, path))
    ]
  }
}

// รายการจากแท็บอื่น (ตัวละคร เกาะ เผ่าพันธุ์ ฯลฯ) → แตกเป็นช่องข้อมูลของรายการนั้นต่อได้
function entityNode (id, path, label) {
  const hit = idIndex.value.get(id)
  const d = SHEETS[hit.key] || {}
  const titleCol = hit.key === 'power' ? 1 : (d.titleCol ?? 1)
  const heads = hit.headers || tables.value[hit.key]?.headers || []
  const next = [...path, id]
  return {
    key: 'e:' + id, kind: 'entity', icon: d.icon || 'link',
    label: label || d.label, text: `${shortName(hit.row.cells[titleCol] || id)} (${id})`,
    hasChildren: !path.includes(id),
    children: () => heads.map((h, i) => ({ h, i, v: (hit.row.cells[i] || '').trim() }))
      .filter(f => f.v && f.i !== 0 && f.i !== titleCol)
      .map(f => fieldNode(f.h, f.v, next, id + ':' + f.i))
  }
}

function personNode (name, role, path, key, lines = []) {
  const id = characterIdOf(name)
  return {
    key: 'c:' + key + ':' + name, kind: 'person', icon: role === 'ถูกเอ่ยถึง' ? 'person_outline' : 'record_voice_over',
    label: role, text: name, count: lines.length,
    hasChildren: lines.length > 0 || !!id,
    children: () => [
      ...lines.map((l, k) => partNode(l, path, key + ':' + name + '.' + k)),
      ...(id && !path.includes(id) ? [entityNode(id, path, 'โปรไฟล์ตัวละคร')] : [])
    ]
  }
}

function fieldNode (h, v, path, key) {
  const name = h.full || h.th
  const head = { icon: fieldIcon(name), label: h.th + (h.en ? ' · ' + h.en : '') }
  // ตัวละคร / ผู้พูด → ทีละคน
  if (/ตัวละคร|ผู้พูด/.test(name)) {
    const { speakers, mentioned } = charsOf(v)
    // ช่อง "ตัวละครในซีน" ไม่ได้บอกว่าใครพูด → ใช้คำว่า "ในซีน"
    const role = /ผู้พูด\s*[:：]/.test(v) || !/ในซีน/.test(name) ? 'ผู้พูด' : 'ในซีน'
    const people = [...speakers.map(n => [n, role]), ...mentioned.map(n => [n, 'ถูกเอ่ยถึง'])]
    if (people.length) {
      return {
        key: 'f:' + key, kind: 'field', ...head, text: people.map(p => p[0]).join(', '), count: people.length,
        children: () => people.map(([n, role]) => personNode(n, role, path, key))
      }
    }
  }
  // บทสนทนา → แยกตามตัวละคร → ประโยคของคนนั้น
  if (/บทสนทนา|เสียง/.test(name)) {
    const groups = dialogueGroups(v)
    if (groups) {
      return {
        key: 'f:' + key, kind: 'field', ...head,
        text: groups.map(([who, ls]) => `${who} (${ls.length})`).join(', '), count: groups.length,
        children: () => groups.map(([who, ls]) => personNode(who, 'บทพูด', path, key, ls))
      }
    }
  }
  return { ...partNode(v, path, key, head), key: 'f:' + key, kind: 'field' }
}

// บรรทัดบทสนทนา (Draft_Scene_Dialogues) → กดดูบริบท ความมั่นใจผู้พูด ประเภท ต้นฉบับ และโปรไฟล์ผู้พูด
function lineNode (d, path) {
  const id = characterIdOf(d.speaker)
  // context_or_action มี "|" แทนตำแหน่งคำพูด เช่น "| หญิงสาวถามสามี" = คำพูดอยู่ก่อนคำบรรยาย
  const ctx = d.ctx.replace(/\s*\|\s*/, ' 【คำพูด】 ').trim()
  const flags = [d.mustCheck ? 'ต้องตรวจผู้พูด' : d.unsure ? 'ผู้พูดอนุมาน' : '', d.quote ? 'คำในอัญประกาศ' : ''].filter(Boolean)
  const kids = [
    ctx && { key: 'x:' + d.id + ':ctx', kind: 'part', icon: 'theater_comedy', label: 'บริบท / การกระทำ', text: ctx },
    d.conf && { key: 'x:' + d.id + ':conf', kind: 'part', icon: d.unsure ? 'help_outline' : 'verified', label: 'ที่มาของผู้พูด', text: d.conf },
    d.type && { key: 'x:' + d.id + ':type', kind: 'part', icon: 'label', label: 'ประเภทบรรทัด', text: d.type },
    d.url && { key: 'x:' + d.id + ':src', kind: 'link', icon: 'description', label: 'ต้นฉบับ', text: d.para ? `ย่อหน้าที่ ${d.para}` : 'เปิดต้นฉบับ', url: d.url },
    id && !path.includes(id) && entityNode(id, path, 'โปรไฟล์ผู้พูด')
  ].filter(Boolean)
  return {
    key: 'l:' + d.id, kind: 'line' + (d.unsure ? ' unsure' : '') + (d.quote ? ' quote' : ''),
    icon: d.mustCheck ? 'report' : d.quote ? 'format_quote' : 'chat_bubble_outline',
    label: `${d.no}. ${d.speaker}${flags.length ? ' · ' + flags.join(' · ') : ''}`,
    text: `“${d.text}”`, children: () => kids
  }
}

function dialogueNode (sc) {
  const lines = sc.dialogues
  const path = [sc.row.id]
  const groups = new Map()
  for (const d of lines) {
    if (!groups.has(d.speaker)) groups.set(d.speaker, [])
    groups.get(d.speaker).push(d)
  }
  const check = lines.filter(d => d.mustCheck).length
  const quotes = lines.filter(d => d.quote).length
  return {
    key: 'd:' + sc.row.id, kind: 'field dialog', icon: 'forum',
    label: 'บทสนทนา (แยกแถว)', count: lines.length,
    text: [...groups].map(([who, ls]) => `${who} ${ls.length}`).join(' · '),
    sub: [check && `ต้องตรวจผู้พูด ${check} บรรทัด`, quotes && `คำในอัญประกาศ ${quotes}`].filter(Boolean).join(' · '),
    children: () => [
      { key: 'd:' + sc.row.id + ':all', kind: 'field', icon: 'format_list_numbered', label: 'ตามลำดับ', count: lines.length,
        text: `${lines[0].speaker}: “${lines[0].text}” …`, children: () => lines.map(d => lineNode(d, path)) },
      ...[...groups].map(([who, ls]) => {
        const id = characterIdOf(who)
        return {
          key: 'd:' + sc.row.id + ':' + who, kind: 'person', icon: 'record_voice_over', label: 'ผู้พูด', text: who, count: ls.length,
          children: () => [...ls.map(d => lineNode(d, path)), ...(id ? [entityNode(id, path, 'โปรไฟล์ตัวละคร')] : [])]
        }
      })
    ]
  }
}

function sceneNodes (sc) {
  const c = sc.cells
  const fields = sc.heads.map((h, i) => ({ h, i, v: (c[i] || '').trim() }))
    .filter(f => f.h && f.v && !(f.h.key === 'location_time' && f.v === (sc.row.cells[5] || '').trim()))
    .map(f => fieldNode(f.h, f.v, [sc.row.id], sc.row.id + ':' + f.i))
  // บทสนทนาต่อจาก "ภาพที่ผู้ชมเห็น"
  if (sc.dialogues.length) fields.splice(Math.min(1, fields.length), 0, dialogueNode(sc))
  return fields
}

// ปุ่มลูกศร ← → เลื่อนซีนตอนเปิดรายละเอียด
function onKey (e) {
  if (e.key === 'ArrowLeft') step(-1)
  else if (e.key === 'ArrowRight') step(1)
}
watch(sceneOpen, v => window[v ? 'addEventListener' : 'removeEventListener']('keydown', onKey), { immediate: true })
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped lang="scss">
.story-card, .scene-card { border-radius: 12px; transition: border-color .15s; }
.story-card:hover, .scene-card:hover { border-color: var(--q-clay, #c08a6a); }
.vol-tabs { border-bottom: 1px solid var(--line); }

$mid: 26px;
.ht-vol, .ht-ch, .ht-scene { cursor: pointer; }
.ht-vol:hover, .ht-ch:hover, .ht-scene:hover { border-color: var(--q-clay, #c08a6a); }
.ht-root { min-width: 160px; border-color: var(--q-plum, #9b7bb5); }
.ht-vol.open, .ht-ch.open { border-color: rgba(192, 138, 106, .55); }
.ht-ch { width: 260px; gap: 4px; }
.ht-ch.detailed { width: 300px; align-items: flex-start; }
.ht-scene { width: 240px; padding: 6px 10px; position: relative; }
.ht-scene__chev { position: absolute; top: 10px; right: 8px; }
.ht-scene.open { border-color: rgba(192, 138, 106, .55); }
.ht-scene.detailed { width: 400px; flex-direction: column; align-items: stretch; gap: 4px; padding: 8px 12px; }
.ht-text { font-size: 13px; line-height: 1.5; color: var(--text-1, inherit); }
.ht-meta { font-size: 12px; color: var(--text-2); margin-top: 2px; }
.ht-ic { margin-right: 4px; vertical-align: -2px; opacity: .7; }
.char-chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
.char-chip {
  font-size: 11.5px; line-height: 1; padding: 4px 8px; border-radius: 999px; cursor: pointer;
  border: 1px solid rgba(192, 138, 106, .55); color: var(--text-1, inherit); background: rgba(192, 138, 106, .12);
  &.mention { border-style: dashed; border-color: rgba(160, 160, 160, .4); background: none; color: var(--text-2); }
  &:hover { border-color: var(--q-clay, #c08a6a); }
  &.active { background: var(--q-clay, #c08a6a); border-color: var(--q-clay, #c08a6a); color: #141414; }
}
.clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.scene-no.scene-no--xs { min-width: 30px; height: 30px; font-size: .85rem; border-radius: 8px; }
.chapter-head { padding-bottom: 6px; border-bottom: 1px solid var(--line); }
.scene-no {
  flex: none; min-width: 40px; height: 40px; padding: 0 6px; border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
  font-size: 1.05rem; font-weight: 600;
  background: var(--surface-2); border: 1px solid var(--line);
}
.scene-no--sm { min-width: 38px; height: 38px; font-size: 1rem; }
.clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.chip-wrap { height: auto; min-height: 22px; white-space: normal; max-width: 100%; }
.scene-dialog { width: 760px; max-width: 95vw; border-radius: 14px; }
.scene-field { padding: 10px 0; }
.scene-field + .scene-field { border-top: 1px solid var(--line); }
.dlg-line { display: flex; gap: 10px; padding: 4px 0; font-size: 14px; line-height: 1.55; }
.dlg-who { flex: none; width: 110px; color: var(--text-2); font-weight: 500; display: inline-flex; align-items: flex-start; }
</style>

<style lang="scss">
/* Tree แนวนอน — ไม่ scoped เพื่อให้ใช้กับ StoryTreeNode (ซ้อนกันไม่จำกัดชั้น) ได้ด้วย */
.ht-scroll {
/* ---- Tree แนวนอน (โหนดชิดบน เส้นเชื่อมที่กึ่งกลางโหนด = 26px) ---- */
$gap: 22px;
$mid: 26px;
$line: 1px solid rgba(160, 160, 160, .35);
& { overflow-x: auto; padding: 8px 4px 24px; }
.ht-item { display: flex; align-items: flex-start; }
.ht-children { position: relative; display: flex; flex-direction: column; padding-left: $gap; }
.ht-children::before { content: ''; position: absolute; left: 0; top: $mid; width: $gap; border-top: $line; }
.ht-branch { position: relative; padding: 0 0 8px $gap; }
.ht-branch::before { content: ''; position: absolute; left: 0; top: $mid; width: $gap; border-top: $line; }
.ht-branch::after { content: ''; position: absolute; left: 0; top: 0; bottom: 0; border-left: $line; }
.ht-branch:first-child::after { top: $mid; }
.ht-branch:last-child::after { bottom: auto; height: $mid; }
.ht-branch:only-child::after { display: none; }
.ht-node {
  flex: none; display: flex; align-items: center; min-height: $mid * 2; box-sizing: border-box;
  padding: 8px 12px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--surface-1, rgba(255,255,255,.02)); transition: border-color .15s;
}

.ht-data { width: 320px; cursor: default; align-items: flex-start; gap: 4px; }
.ht-data:not(.leaf), .ht-data.link { cursor: pointer; }
.ht-data:not(.leaf):hover, .ht-data.link:hover { border-color: var(--q-clay, #c08a6a); }
.ht-data.open { border-color: rgba(192, 138, 106, .55); }
.ht-data.entity { border-color: rgba(155, 123, 181, .55); }
.ht-data.person { width: 240px; }
.ht-data.line { width: 340px; }
.ht-data.line.unsure { border-left: 3px solid rgba(230, 180, 80, .7); }
.ht-data.line.quote { border-style: dashed; }
.ht-data.dialog { border-color: rgba(120, 170, 200, .5); }
.ht-data.link { width: 240px; }
.ht-data__label { font-size: 11.5px; color: var(--text-2); display: flex; align-items: center; margin-bottom: 2px; }
.ht-data__count {
  margin-left: 6px; font-size: 10.5px; padding: 1px 6px; border-radius: 999px;
  background: var(--surface-2); border: 1px solid var(--line);
}
.ht-data__text { font-size: 13px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; }
.ht-data.person .ht-data__text, .ht-data.entity .ht-data__text { font-weight: 500; }
.ht-data__sub { font-size: 11.5px; color: var(--text-2); margin-top: 2px; }
.clamp-4 { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
}
</style>

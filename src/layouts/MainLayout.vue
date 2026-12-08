<template>
  <q-layout view="hHh Lpr lFf">
    <q-header class="app-header">
      <q-toolbar>
        <q-btn flat dense round icon="menu" aria-label="เมนู" @click="drawer = !drawer" />
        <q-toolbar-title class="cursor-pointer" @click="$router.push('/')">
          <q-icon name="auto_stories" color="accent" class="q-mr-sm" /><span class="text-weight-medium">Novel Master</span>
        </q-toolbar-title>

        <q-input
          v-model="q" dense borderless
          placeholder="ค้นหาทุกอย่าง…" class="gt-xs q-mr-sm app-search" style="width: 280px"
          @keyup.enter="doSearch" clearable
        >
          <template #prepend><q-icon name="search" class="q-ml-sm" /></template>
        </q-input>
        <q-btn class="lt-sm" flat round icon="search" @click="$router.push({ name: 'search' })" />

        <q-btn flat round :icon="$q.dark.isActive ? 'light_mode' : 'dark_mode'" @click="toggleDark">
          <q-tooltip>สลับโหมดสว่าง/มืด</q-tooltip>
        </q-btn>
        <q-btn flat round icon="refresh" :loading="state.loading" @click="refresh">
          <q-tooltip>
            ดึงข้อมูลล่าสุดจาก Google Sheet
            <div v-if="state.loadedAt">อัปเดตล่าสุด {{ new Date(state.loadedAt).toLocaleString('th-TH') }}</div>
            <div v-if="uploadEnabled">Apps Script v{{ scriptVersion || '?' }}</div>
          </q-tooltip>
        </q-btn>
        <q-btn flat round icon="open_in_new" :href="sheetUrl" target="_blank">
          <q-tooltip>เปิด Google Sheet</q-tooltip>
        </q-btn>
      </q-toolbar>
      <q-linear-progress v-if="state.loading" indeterminate color="accent" size="2px" />
    </q-header>

    <q-drawer v-model="drawer" show-if-above bordered :width="256" class="app-drawer">
      <q-list padding tag="nav" aria-label="เมนูหลัก">
        <q-item dense clickable to="/" exact class="nav-item" active-class="nav-active">
          <q-item-section avatar><q-icon name="dashboard" color="grey-6" /></q-item-section>
          <q-item-section>ภาพรวม</q-item-section>
        </q-item>
        <q-item dense clickable :to="{ name: 'aiWorkspace' }" class="nav-item" active-class="nav-active">
          <q-item-section avatar><q-icon name="auto_awesome" color="accent" /></q-item-section>
          <q-item-section>พื้นที่ทำงาน AI</q-item-section>
        </q-item>
        <q-item dense clickable :to="{ name: 'novels' }" exact class="nav-item" active-class="nav-active"
          :class="{ 'nav-active': route.name === 'novel' || route.name === 'read' }">
          <q-item-section avatar><q-icon name="auto_stories" color="grey-6" /></q-item-section>
          <q-item-section>นิยายทั้งหมด</q-item-section>
        </q-item>

        <q-separator spaced />
        <q-expansion-item v-for="section in sections" :key="section.label" dense
          :label="section.label" :icon="section.icon"
          :model-value="openSection === section.label"
          :header-class="section.keys.includes(route.name) ? 'nav-item nav-active' : 'nav-item'"
          @update:model-value="toggleSection(section.label, $event)">
          <q-item v-for="key in section.keys" :key="key" dense clickable :to="{ name: key }"
            class="nav-item nav-subitem" active-class="nav-active">
            <q-item-section avatar><q-icon :name="SHEETS[key].icon" :color="SHEETS[key].color" size="18px" /></q-item-section>
            <q-item-section>{{ SHEETS[key].label }}</q-item-section>
          </q-item>
        </q-expansion-item>
      </q-list>
      <div v-if="state.loadedAt && uploadEnabled && scriptVersion && scriptOutdated" class="q-px-md q-pb-sm text-caption text-warning">
        Apps Script ยังไม่ได้ deploy v{{ EXPECTED_SCRIPT_VERSION }}
        <q-tooltip>วางโค้ดใหม่จาก apps-script/Code.gs แล้ว Deploy → Manage deployments → ✎ → New version</q-tooltip>
      </div>
    </q-drawer>

    <q-page-container>
      <q-banner v-if="state.error" class="bg-negative text-white" inline-actions>
        {{ state.error }}
        <template #action><q-btn flat label="ลองใหม่" @click="refresh" /></template>
      </q-banner>
      <router-view />
    </q-page-container>

    <DetailDialog />
  </q-layout>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useRoute, useRouter } from 'vue-router'
import { SHEETS, SHEET_ID } from '@/config/sheets'
import { useNovelData } from '@/composables/useNovelData'
import DetailDialog from '@/components/DetailDialog.vue'
import { useManuscripts } from '@/composables/useManuscripts'
import { uploadEnabled, fetchScriptVersion, EXPECTED_SCRIPT_VERSION } from '@/services/uploadService'

const $q = useQuasar()
const router = useRouter()
const route = useRoute()
const { state, loadAll } = useNovelData()
const { loadDocList } = useManuscripts()

const drawer = ref(false)
const q = ref('')
const sheetUrl = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`

const sections = [
  { label: 'โลกและตัวละคร', icon: 'public', keys: ['islands', 'characters', 'races', 'factions', 'monsters', 'power', 'skills'] },
  { label: 'ไทม์ไลน์และ Canon', icon: 'timeline', keys: ['timeline', 'events', 'battles', 'facts', 'conflicts', 'links'] },
  {
    label: 'ฉบับร่างและสตอรีบอร์ด', icon: 'folder_open',
    keys: ['draftStoryboards', 'draftNovelIndex', 'draftStory02', 'draftRenIndex', 'draftDragon', 'draftMonsters', 'draftDemonRanks', 'draftPowerRanks']
  }
]
const openSection = ref(null)

watch(() => route.name, name => {
  openSection.value = sections.find(section => section.keys.includes(name))?.label ?? null
}, { immediate: true })

function toggleSection (label, open) {
  if (open) openSection.value = label
  else if (openSection.value === label) openSection.value = null
}

function doSearch () {
  if (q.value?.trim()) router.push({ name: 'search', query: { q: q.value.trim() } })
}

// ค่าเริ่มต้นเป็นโหมดมืด (#141414); จำค่าที่ผู้ใช้สลับไว้
const MODE_KEY = 'novel-master:mode'

function toggleDark () {
  $q.dark.toggle()
  try { localStorage.setItem(MODE_KEY, $q.dark.isActive ? 'dark' : 'light') } catch { /* ignore */ }
}

async function refresh () {
  loadDocList({ force: true })
  await loadAll({ force: true })
  if (!state.error) $q.notify({ type: 'positive', message: 'อัปเดตข้อมูลจาก Google Sheet แล้ว', timeout: 1500 })
}

const scriptVersion = ref(null)
const verNum = v => (v || '0').split('.').reduce((a, n) => a * 1000 + Number(n || 0), 0)
const scriptOutdated = computed(() => verNum(scriptVersion.value) < verNum(EXPECTED_SCRIPT_VERSION))
onMounted(() => {
  fetchScriptVersion().then(v => { scriptVersion.value = v })
  try {
    localStorage.removeItem('novel-master:theme') // ล้างค่าธีมเก่า (Dim/Warm)
    $q.dark.set(localStorage.getItem(MODE_KEY) !== 'light')
  } catch { $q.dark.set(true) }
  loadAll()
})
</script>

<style scoped>
.nav-item {
  min-height: 40px;
}

.nav-subitem {
  margin-inline-start: 24px;
  font-size: 0.875rem;
}
</style>

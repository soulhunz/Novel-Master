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
          <q-tooltip>ดึงข้อมูลล่าสุดจาก Google Sheet</q-tooltip>
        </q-btn>
        <q-btn flat round icon="open_in_new" :href="sheetUrl" target="_blank">
          <q-tooltip>เปิด Google Sheet</q-tooltip>
        </q-btn>
      </q-toolbar>
      <q-linear-progress v-if="state.loading" indeterminate color="accent" size="2px" />
    </q-header>

    <q-drawer v-model="drawer" show-if-above bordered :width="256" class="app-drawer">
      <q-list padding>
        <q-item clickable to="/" exact class="nav-item" active-class="nav-active">
          <q-item-section avatar><q-icon name="dashboard" color="grey-6" /></q-item-section>
          <q-item-section>ภาพรวม</q-item-section>
        </q-item>
        <q-separator spaced />

        <!-- นิยาย -->
        <q-item-label header class="q-py-xs">นิยาย</q-item-label>
        <q-item v-for="n in novels" :key="n.id" clickable :to="`/novel/${n.id}`" class="nav-item" active-class="nav-active">
          <q-item-section avatar><q-icon name="menu_book" color="clay" /></q-item-section>
          <q-item-section>
            <q-item-label lines="1">{{ n.cells[1] }}</q-item-label>
            <q-item-label caption>{{ n.id }}</q-item-label>
          </q-item-section>
        </q-item>
        <q-item clickable to="/novels" exact class="nav-item" active-class="nav-active">
          <q-item-section avatar><q-icon name="auto_stories" color="grey-6" /></q-item-section>
          <q-item-section>
            <q-item-label lines="1">{{ novels.length ? 'นิยายทั้งหมด' : 'โครงเรื่อง' }}</q-item-label>
            <q-item-label caption>Novels</q-item-label>
          </q-item-section>
          <q-item-section side><q-badge class="soft-badge" :label="novels.length" /></q-item-section>
        </q-item>

        <q-separator spaced />
        <q-item-label header class="q-py-xs">ข้อมูลโลก</q-item-label>
        <q-item
          v-for="(def, key) in navSheets" :key="key" clickable :to="`/${key}`"
          class="nav-item" active-class="nav-active"
        >
          <q-item-section avatar><q-icon :name="def.icon" :color="def.color" /></q-item-section>
          <q-item-section>
            <q-item-label lines="1">{{ def.label }}</q-item-label>
            <q-item-label caption>{{ def.en }}</q-item-label>
          </q-item-section>
          <q-item-section side v-if="counts[key] != null">
            <q-badge class="soft-badge" :label="counts[key]" />
          </q-item-section>
        </q-item>
      </q-list>
      <div class="q-pa-md text-caption" style="color: var(--text-2)" v-if="state.loadedAt">
        อัปเดตล่าสุด {{ new Date(state.loadedAt).toLocaleString('th-TH') }}
        <div v-if="uploadEnabled" class="q-mt-xs">
          Apps Script v{{ scriptVersion || '?' }}
          <span v-if="scriptOutdated" class="text-warning">
            — ยังไม่ได้ deploy v{{ EXPECTED_SCRIPT_VERSION }}
            <q-tooltip>วางโค้ดใหม่จาก apps-script/Code.gs แล้ว Deploy → Manage deployments → ✎ → New version</q-tooltip>
          </span>
        </div>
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
import { ref, computed, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { useRouter } from 'vue-router'
import { SHEETS, SHEET_ID } from '@/config/sheets'
import { useNovelData } from '@/composables/useNovelData'
import DetailDialog from '@/components/DetailDialog.vue'
import { useManuscripts } from '@/composables/useManuscripts'
import { uploadEnabled, fetchScriptVersion, EXPECTED_SCRIPT_VERSION } from '@/services/uploadService'

const $q = useQuasar()
const router = useRouter()
const { state, loadAll, tables } = useNovelData()
const { loadDocList } = useManuscripts()

const drawer = ref(false)
const q = ref('')
const sheetUrl = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`

const navSheets = Object.fromEntries(Object.entries(SHEETS).filter(([, d]) => !d.hidden))
const novels = computed(() => tables.value.novels?.rows || [])

const counts = computed(() => {
  const out = {}
  for (const [k, t] of Object.entries(tables.value)) out[k] = t.rows.length
  return out
})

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

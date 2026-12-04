<template>
  <q-page padding>
    <div class="row items-center q-mb-md q-col-gutter-sm">
      <div class="col-12 col-md">
        <div class="page-title">
          <q-icon :name="def.icon" :color="def.color" class="q-mr-sm" />{{ def.label }}
          <span class="page-sub">· {{ def.en }} ({{ filtered.length }})</span>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-md-3" v-if="groupOptions.length > 1">
        <q-select v-model="group" :options="groupOptions" dense outlined clearable
          :label="headers[def.groupCol]?.th" emit-value map-options />
      </div>
      <div class="col-auto">
        <q-btn-toggle v-model="view" dense unelevated toggle-color="primary" :options="[
          { value: 'table', icon: 'table_chart', slot: 't' },
          { value: 'cards', icon: 'grid_view', slot: 'c' }
        ]">
          <template #t><q-tooltip>ตาราง</q-tooltip></template>
          <template #c><q-tooltip>การ์ด</q-tooltip></template>
        </q-btn-toggle>
      </div>
      <div class="col-12 col-sm-6 col-md-3">
        <q-input v-model="search" dense outlined clearable placeholder="ค้นหาในหน้านี้…">
          <template #prepend><q-icon name="search" /></template>
        </q-input>
      </div>
    </div>

    <div v-if="!rows.length && state.loading" class="row q-col-gutter-md">
      <div v-for="n in 6" :key="n" class="col-12 col-sm-6 col-lg-4">
        <q-skeleton height="180px" />
      </div>
    </div>

    <SheetTable v-else-if="view === 'table'" :headers="headers" :rows="filtered" :def="def" />

    <div v-else class="row q-col-gutter-md">
      <div v-for="row in filtered" :key="row.id" class="col-12 col-sm-6 col-lg-4">
        <EntityCard :row="row" :def="def" :headers="headers" />
      </div>
      <div v-if="!filtered.length" class="col-12 text-center text-grey q-pa-xl">
        <q-icon name="search_off" size="48px" /><div>ไม่พบข้อมูล</div>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { SHEETS } from '@/config/sheets'
import { useNovelData } from '@/composables/useNovelData'
import EntityCard from '@/components/EntityCard.vue'
import SheetTable from '@/components/SheetTable.vue'

const props = defineProps({ sheetKey: { type: String, required: true } })
const { state, tables } = useNovelData()

const search = ref('')
const VIEW_KEY = 'novel-master:view'
const view = ref((() => { try { return localStorage.getItem(VIEW_KEY) || 'table' } catch { return 'table' } })())
watch(view, v => { try { localStorage.setItem(VIEW_KEY, v) } catch { /* ignore */ } })
const group = ref(null)
watch(() => props.sheetKey, () => { search.value = ''; group.value = null })

const def = computed(() => SHEETS[props.sheetKey])
const table = computed(() => tables.value[props.sheetKey] || { headers: [], rows: [] })
const headers = computed(() => table.value.headers)
const rows = computed(() => table.value.rows)

const groupOptions = computed(() => {
  if (def.value.groupCol == null) return []
  return [...new Set(rows.value.map(r => r.cells[def.value.groupCol]).filter(Boolean))]
})

const filtered = computed(() => {
  const s = (search.value || '').toLowerCase()
  return rows.value.filter(r =>
    (!group.value || r.cells[def.value.groupCol] === group.value) &&
    (!s || r.cells.some(c => c.toLowerCase().includes(s)))
  )
})
</script>

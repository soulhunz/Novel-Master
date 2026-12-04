<template>
  <q-page padding>
    <div class="page-title q-mb-md">
      <q-icon name="auto_fix_high" color="ochre" class="q-mr-sm" />สกิล
      <span class="page-sub">· Skills ({{ filtered.length }})</span>
    </div>

    <div class="row q-col-gutter-sm q-mb-md">
      <div class="col-12 col-sm-6 col-md-3">
        <q-select v-model="fSource" :options="opts(3)" label="แหล่งพลังงาน" dense outlined clearable multiple use-chips />
      </div>
      <div class="col-12 col-sm-6 col-md-3">
        <q-select v-model="fCat" :options="opts(2)" label="ประเภท" dense outlined clearable multiple use-chips />
      </div>
      <div class="col-12 col-sm-6 col-md-3">
        <q-select v-model="fTier" :options="opts(4)" label="ระดับขั้น" dense outlined clearable multiple use-chips />
      </div>
      <div class="col-12 col-sm-6 col-md-3">
        <q-input v-model="search" dense outlined clearable placeholder="ค้นหาสกิล…">
          <template #prepend><q-icon name="search" /></template>
        </q-input>
      </div>
    </div>

    <q-table
      :rows="filtered" :columns="columns" row-key="id" flat bordered
      :loading="state.loading && !rows.length" :pagination="{ rowsPerPage: 25 }"
      :rows-per-page-options="[25, 50, 100, 0]" wrap-cells
      @row-click="(_, r) => openId(r.id)" class="cursor-pointer"
    >
      <template #body-cell-tier="p">
        <q-td :props="p"><q-badge outline :color="tierColor(p.value)" :label="p.value" /></q-td>
      </template>
      <template #body-cell-source="p">
        <q-td :props="p"><q-chip dense outline :color="srcColor(p.value)">{{ p.value }}</q-chip></q-td>
      </template>
    </q-table>
  </q-page>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useNovelData } from '@/composables/useNovelData'
import { useDetail } from '@/composables/useDetail'

const { state, tables } = useNovelData()
const { openId } = useDetail()

const search = ref('')
const fSource = ref(null)
const fCat = ref(null)
const fTier = ref(null)

const table = computed(() => tables.value.skills || { headers: [], rows: [] })
const rows = computed(() => table.value.rows)
const h = i => table.value.headers[i]?.th || ''

const columns = computed(() => [
  { name: 'id', label: 'ID', field: r => r.cells[0], align: 'left', sortable: true, style: 'width: 90px' },
  { name: 'name', label: h(1), field: r => r.cells[1], align: 'left', sortable: true, classes: 'text-weight-bold' },
  { name: 'cat', label: h(2), field: r => r.cells[2], align: 'left', sortable: true },
  { name: 'source', label: h(3), field: r => r.cells[3], align: 'left', sortable: true },
  { name: 'tier', label: h(4), field: r => r.cells[4], align: 'left', sortable: true },
  { name: 'effect', label: h(6), field: r => r.cells[6], align: 'left', style: 'min-width: 260px' },
  { name: 'cost', label: h(7), field: r => r.cells[7], align: 'left', style: 'min-width: 180px' }
])

const opts = i => [...new Set(rows.value.map(r => r.cells[i]).filter(Boolean))]
const inSel = (sel, v) => !sel?.length || sel.includes(v)

const filtered = computed(() => {
  const s = (search.value || '').toLowerCase()
  return rows.value.filter(r =>
    inSel(fSource.value, r.cells[3]) && inSel(fCat.value, r.cells[2]) && inSel(fTier.value, r.cells[4]) &&
    (!s || r.cells.some(c => c.toLowerCase().includes(s)))
  )
})

const tierColor = t => ['grey-6', 'moss', 'steel', 'plum', 'ochre', 'rose'][Number((t.match(/\d/) || [0])[0])] || 'grey'
const srcColor = s => ({ 'SRC-MNA': 'steel', 'SRC-AUR': 'rose', 'SRC-DIV': 'ochre', 'SRC-VOD': 'plum', 'SRC-TEC': 'slate' })[s] || 'grey'
</script>

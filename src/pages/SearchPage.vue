<template>
  <q-page padding>
    <q-input v-model="q" outlined autofocus clearable placeholder="ค้นหาชื่อ รหัส หรือข้อความใดก็ได้…" class="q-mb-md">
      <template #prepend><q-icon name="search" /></template>
    </q-input>

    <div v-if="q && q.length >= 1" class="text-grey q-mb-sm">พบ {{ results.length }} รายการ</div>
    <q-list bordered separator v-if="results.length">
      <q-item v-for="r in results" :key="r.id" clickable @click="openId(r.id)">
        <q-item-section avatar><div class="icon-tile"><q-icon :name="r.def.icon" :color="r.def.color" size="22px" /></div></q-item-section>
        <q-item-section>
          <q-item-label>{{ r.title }} <span class="text-grey text-caption">· {{ r.id }}</span></q-item-label>
          <q-item-label caption lines="2">
            <b>{{ r.field }}:</b> {{ r.snippet }}
          </q-item-label>
        </q-item-section>
        <q-item-section side><q-badge class="soft-badge" :label="r.def.label" /></q-item-section>
      </q-item>
    </q-list>
  </q-page>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { SHEETS } from '@/config/sheets'
import { useNovelData } from '@/composables/useNovelData'
import { useDetail } from '@/composables/useDetail'

const route = useRoute()
const router = useRouter()
const { tables, idIndex } = useNovelData()
const { openId } = useDetail()

const q = ref(route.query.q || '')
watch(() => route.query.q, v => { q.value = v || '' })
watch(q, v => router.replace({ query: v ? { q: v } : {} }))

const results = computed(() => {
  const s = (q.value || '').trim().toLowerCase()
  if (!s) return []
  const out = []
  for (const [id, hit] of idIndex.value) {
    const def = SHEETS[hit.key]
    const cells = hit.row.cells
    const i = cells.findIndex(c => c.toLowerCase().includes(s))
    if (i < 0) continue
    const headers = hit.headers || tables.value[hit.key]?.headers || []
    const text = cells[i]
    const pos = text.toLowerCase().indexOf(s)
    const snippet = (pos > 40 ? '…' : '') + text.slice(Math.max(0, pos - 40), pos + 80)
    out.push({
      id, def, field: headers[i]?.th || '',
      title: hit.key === 'power' ? cells[1] : cells[def.titleCol ?? 1],
      snippet, score: i
    })
  }
  return out.sort((a, b) => a.score - b.score)
})
</script>

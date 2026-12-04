<template>
  <q-page padding>
    <div class="row items-center q-mb-md q-col-gutter-sm">
      <div class="col-12 col-md">
        <div class="page-title">
          <q-icon name="hub" color="plum" class="q-mr-sm" />ความเชื่อมโยง
          <span class="page-sub">· Cross Links ({{ rows.length }})</span>
        </div>
      </div>
      <div class="col-auto">
        <q-btn-toggle v-model="view" dense unelevated toggle-color="primary" :options="[
          { label: 'Tree', value: 'tree', icon: 'account_tree' },
          { label: 'ตาราง', value: 'table', icon: 'table_chart' }
        ]" />
      </div>
      <div class="col-auto" v-if="view === 'tree'">
        <q-btn flat dense icon="unfold_more" label="ขยาย" @click="tree?.expandAll()" />
        <q-btn flat dense icon="unfold_less" label="ยุบ" @click="tree?.collapseAll()" />
      </div>
    </div>

    <SheetTable v-if="view === 'table'" :headers="headers" :rows="rows" :def="def" />

    <q-card v-else flat bordered class="q-pa-sm">
      <q-tree ref="tree" :nodes="nodes" node-key="key" v-model:expanded="expanded" no-transition>
        <template #default-header="{ node }">
          <div class="row items-center no-wrap q-gutter-x-sm q-py-xs">
            <EntityImage v-if="node.kind === 'char'" :src="node.img" icon="person" width="32px" icon-size="16px" />
            <q-icon v-else :name="node.icon" :color="node.color" size="22px" />
            <div>
              <div :class="node.kind === 'link' ? 'text-plum text-weight-medium' : 'text-weight-bold'">
                <LinkedText v-if="node.kind === 'target'" :text="node.label" />
                <span v-else>{{ node.label }}</span>
              </div>
              <div v-if="node.caption" class="text-caption text-grey">{{ node.caption }}</div>
            </div>
            <q-badge v-if="node.badge" outline :color="node.badgeColor" :label="node.badge" class="q-ml-sm" />
            <q-btn v-if="node.openId" flat round dense size="sm" icon="open_in_new" @click.stop="openId(node.openId)">
              <q-tooltip>ดูรายละเอียด</q-tooltip>
            </q-btn>
          </div>
        </template>
        <template #default-body="{ node }">
          <div v-if="node.kind === 'target'" class="q-pl-lg q-pb-sm text-body2" style="max-width: 760px">
            <div v-for="f in node.fields" :key="f.label" class="q-mb-xs">
              <span class="field-label">{{ f.label }}:</span> <LinkedText :text="f.value" />
            </div>
          </div>
        </template>
      </q-tree>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { SHEETS } from '@/config/sheets'
import { useNovelData } from '@/composables/useNovelData'
import { useDetail } from '@/composables/useDetail'
import { rowImage } from '@/utils/image'
import SheetTable from '@/components/SheetTable.vue'
import LinkedText from '@/components/LinkedText.vue'
import EntityImage from '@/components/EntityImage.vue'

const { tables, idIndex } = useNovelData()
const { openId } = useDetail()

const def = SHEETS.links
const view = ref('tree')
const tree = ref(null)
const expanded = ref([])

const headers = computed(() => tables.value.links?.headers || [])
const rows = computed(() => tables.value.links?.rows || [])

const revealColor = s => /ยังไม่/.test(s) ? 'grey-6' : /เปิดเผย/.test(s) ? 'sage' : 'steel'

// โครงสร้าง: เกาะ → ตัวละครต้นทาง → ลิงก์ (LNK) → ปลายทาง (+ รายละเอียด)
const nodes = computed(() => {
  const islands = new Map()
  for (const r of rows.value) {
    const [lnk, from, to, type, details, trigger, reveal] = r.cells
    const srcId = (from.match(/^[A-Z]{3}[\w-]*/) || [from])[0]
    const srcHit = idIndex.value.get(srcId)
    const islId = (srcId.match(/^ISL\d{2}/) || ['GLB'])[0]
    if (!islands.has(islId)) {
      const isl = idIndex.value.get(islId)
      islands.set(islId, {
        key: islId, kind: 'island', icon: 'public', color: 'teal',
        label: isl ? isl.row.cells[1] : (islId === 'GLB' ? 'ระดับโลก (Global)' : islId),
        caption: islId, openId: isl ? islId : null, children: [], _chars: new Map()
      })
    }
    const island = islands.get(islId)
    if (!island._chars.has(srcId)) {
      const chNode = {
        key: `${islId}/${srcId}`, kind: 'char',
        label: srcHit ? srcHit.row.cells[1] : from,
        caption: srcHit ? `${srcId} · ${srcHit.row.cells[3] || ''}` : '',
        img: srcHit ? rowImage(srcHit.row, tables.value[srcHit.key]?.headers) : '',
        openId: srcHit ? srcId : null, children: []
      }
      island._chars.set(srcId, chNode)
      island.children.push(chNode)
    }
    const fields = [
      { label: headers.value[4]?.th, value: details },
      { label: headers.value[5]?.th, value: trigger },
      { label: headers.value[6]?.th, value: reveal }
    ].filter(f => f.value)
    island._chars.get(srcId).children.push({
      key: lnk, kind: 'link', icon: 'link', color: 'purple',
      label: `${lnk} · ${type}`, badge: reveal, badgeColor: revealColor(reveal),
      openId: lnk,
      children: [{ key: `${lnk}/to`, kind: 'target', icon: 'east', color: 'accent', label: to, fields }]
    })
  }
  return [...islands.values()].map(({ _chars, ...n }) => n)
})

// ขยายทุกโหนดตอนโหลดครั้งแรก
watch(nodes, ns => {
  if (expanded.value.length) return
  const keys = []
  const walk = list => list.forEach(n => { keys.push(n.key); n.children && walk(n.children) })
  walk(ns)
  expanded.value = keys
}, { immediate: true })
</script>

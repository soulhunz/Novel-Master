<template>
  <q-page padding>
    <div class="page-title q-mb-md">
      <q-icon name="timeline" color="rose" class="q-mr-sm" />ไทม์ไลน์เนื้อเรื่อง
    </div>

    <q-timeline layout="dense" color="rose">
      <q-timeline-entry
        v-for="(row, ri) in rows" :key="ri"
        :title="row.cells[0]" icon="menu_book"
      >
        <q-card flat bordered>
          <q-card-section>
            <template v-for="(h, i) in headers.slice(1)" :key="i">
              <div v-if="row.cells[i + 1] && !isPlaceholder(row.cells[i + 1])" class="q-mb-sm">
                <div class="field-label">{{ h.th }}</div>
                <LinkedText :text="row.cells[i + 1]" />
              </div>
            </template>
          </q-card-section>
        </q-card>
      </q-timeline-entry>
    </q-timeline>
  </q-page>
</template>

<script setup>
import { computed } from 'vue'
import { useNovelData } from '@/composables/useNovelData'
import LinkedText from '@/components/LinkedText.vue'

const { tables } = useNovelData()
const headers = computed(() => tables.value.timeline?.headers || [])
const rows = computed(() => tables.value.timeline?.rows || [])
// ซ่อนช่องที่ยังเป็นข้อความรอใส่ เช่น "(รอวางเส้นเรื่องเกาะที่ 2)"
const isPlaceholder = t => /^\(รอ.*\)$/.test(t)
</script>

<template>
  <q-page padding>
    <div class="page-title q-mb-xs" style="font-size: 1.9rem">คลังข้อมูลนิยาย</div>
    <div class="page-sub q-mb-lg">
      ข้อมูลทั้งหมดดึงสดจาก Google Sheet — แก้ไขในชีต แล้วกดปุ่ม <q-icon name="refresh" /> ด้านบนเพื่ออัปเดต
    </div>

    <div class="row q-col-gutter-md q-mb-xl">
      <div v-for="(def, key) in navSheets" :key="key" class="col-6 col-sm-4 col-md-3">
        <q-card flat bordered class="entity-card" @click="$router.push(`/${key}`)">
          <q-card-section class="row items-center no-wrap">
            <div class="icon-tile"><q-icon :name="def.icon" :color="def.color" size="24px" /></div>
            <div class="q-ml-md">
              <div class="page-title">{{ count(key) }}</div>
              <div class="field-label">{{ def.label }}</div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <div class="text-h6 q-mb-sm"><q-icon name="auto_stories" color="clay" /> นิยาย</div>
    <div class="row q-col-gutter-md q-mb-xl">
      <div v-for="n in novels" :key="n.id" class="col-12 col-sm-6 col-lg-4">
        <q-card flat bordered class="entity-card" @click="$router.push(`/novel/${n.id}`)">
          <q-card-section>
            <div class="field-label">{{ n.id }}<span v-if="n.cells[2]"> · {{ n.cells[2] }}</span></div>
            <div class="text-subtitle1 text-weight-medium">{{ n.cells[1] }}</div>
            <div class="text-body2 ellipsis-2-lines q-mt-xs" style="color: var(--text-2)">{{ n.cells[3] }}</div>
          </q-card-section>
        </q-card>
      </div>
      <div v-if="!novels.length" class="col-12">
        <q-btn outline no-caps color="clay" icon="add" label="ตั้งค่าโครงเรื่องนิยาย" to="/novels" />
      </div>
    </div>

    <template v-if="islands.length">
      <div class="text-h6 q-mb-sm"><q-icon name="public" color="sage" /> เกาะ</div>
      <div class="row q-col-gutter-md q-mb-xl">
        <div v-for="row in islands" :key="row.id" class="col-12 col-md-6">
          <q-card flat bordered class="entity-card" @click="openId(row.id)">
            <q-card-section>
              <div class="text-caption text-grey">{{ row.id }}</div>
              <div class="text-h6">{{ row.cells[1] }}</div>
              <div class="text-body2 q-mt-sm">{{ row.cells[2] }}</div>
              <div class="text-body2 q-mt-sm text-rose" v-if="row.cells[5]">
                <q-icon name="warning" /> {{ row.cells[5] }}
              </div>
            </q-card-section>
          </q-card>
        </div>
      </div>
    </template>

    <template v-if="mainChars.length">
      <div class="text-h6 q-mb-sm"><q-icon name="groups" color="clay" /> ตัวละครหลัก</div>
      <div class="row q-col-gutter-md">
        <div v-for="row in mainChars" :key="row.id" class="col-12 col-sm-6 col-md-4 col-lg-3 col-xl-2">
          <q-card flat bordered class="entity-card" @click="openId(row.id)">
            <q-card-section>
              <q-badge outline color="clay" :label="row.cells[3]" class="q-mb-sm" />
              <div class="text-subtitle1 text-weight-bold">{{ row.cells[1] }}</div>
              <div class="text-caption text-grey">{{ row.cells[4] }}</div>
            </q-card-section>
          </q-card>
        </div>
      </div>
    </template>
  </q-page>
</template>

<script setup>
import { computed } from 'vue'
import { SHEETS } from '@/config/sheets'
import { useNovelData } from '@/composables/useNovelData'
import { useDetail } from '@/composables/useDetail'

const { tables, powerSections } = useNovelData()
const { openId } = useDetail()

const count = key => key === 'power'
  ? powerSections.value.find(s => s.rows.some(r => /^SRC-/.test(r[0])))?.rows.length ?? 0
  : tables.value[key]?.rows.length ?? 0

const navSheets = Object.fromEntries(Object.entries(SHEETS).filter(([, d]) => !d.hidden))
const novels = computed(() => tables.value.novels?.rows || [])
const islands = computed(() => tables.value.islands?.rows || [])
const mainChars = computed(() => (tables.value.characters?.rows || []).filter(r => r.id.startsWith('ISL')))
</script>

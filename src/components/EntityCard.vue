<template>
  <q-card class="entity-card" flat bordered @click="openId(row.id)">
    <q-card-section class="q-pb-sm">
      <div class="row items-center no-wrap q-gutter-x-sm">
        <EntityImage :src="rowImage(row, headers)" :icon="def.icon" width="56px" icon-size="22px" />
        <div class="col">
          <div class="text-caption text-grey">{{ row.id }}</div>
          <div class="text-subtitle1 text-weight-bold ellipsis-2-lines">{{ row.cells[def.titleCol] }}</div>
        </div>
      </div>
    </q-card-section>
    <q-card-section v-if="chips.length" class="q-py-none">
      <q-chip v-for="(c, i) in chips" :key="i" dense square outline :color="def.color" class="q-ml-none">
        {{ c }}
      </q-chip>
    </q-card-section>
    <q-card-section class="q-pt-sm">
      <div v-for="ci in def.subtitleCols" :key="ci" class="text-body2 ellipsis-3-lines q-mb-xs">
        <span class="text-grey-7">{{ headers[ci]?.th }}:</span> {{ row.cells[ci] }}
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
import { computed } from 'vue'
import { useDetail } from '@/composables/useDetail'
import { rowImage } from '@/utils/image'
import EntityImage from './EntityImage.vue'

const props = defineProps({
  row: { type: Object, required: true },
  def: { type: Object, required: true },
  headers: { type: Array, default: () => [] }
})
const { openId } = useDetail()
const chips = computed(() => (props.def.chipCols || []).map(i => props.row.cells[i]).filter(Boolean))
</script>

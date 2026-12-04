<template>
  <div>
    <div v-if="c[PL.outline]" class="text-body1"><LinkedText :text="c[PL.outline]" /></div>
    <div v-if="c[PL.chars] || c[PL.setting] || c[PL.foreshadow]" class="meta q-mt-sm">
      <div v-if="c[PL.chars]"><span class="field-label">{{ label(PL.chars, 'ตัวละคร') }}:</span> <LinkedText :text="c[PL.chars]" /></div>
      <div v-if="c[PL.setting]"><span class="field-label">{{ label(PL.setting, 'ฉาก') }}:</span> <LinkedText :text="c[PL.setting]" /></div>
      <div v-if="c[PL.foreshadow]"><span class="field-label">{{ label(PL.foreshadow, 'ปมที่ปูไว้') }}:</span> <LinkedText :text="c[PL.foreshadow]" /></div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { PL } from '@/composables/useNovels'
import LinkedText from './LinkedText.vue'

const props = defineProps({ row: { type: Object, required: true }, headers: { type: Array, default: () => [] } })
const c = computed(() => props.row.cells)
const label = (i, fallback) => props.headers[i]?.th || fallback
</script>

<style scoped>
.meta { font-size: .9rem; color: var(--text-2); display: grid; gap: 2px; }
</style>

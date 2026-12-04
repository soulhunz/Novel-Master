<template>
  <div class="entity-image" :style="{ width, aspectRatio: ratio }">
    <q-img v-if="src && !failed" :key="attempt" :src="url" :ratio="ratioNum" fit="cover" class="fit"
      referrerpolicy="no-referrer" no-spinner @error="onError" />
    <div v-else class="entity-image__ph column flex-center">
      <q-icon :name="icon" :size="iconSize" />
      <div v-if="label" class="text-caption q-mt-xs">{{ label }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  src: { type: String, default: '' },
  width: { type: String, default: '72px' },
  ratio: { type: String, default: '3 / 4' },
  icon: { type: String, default: 'image' },
  iconSize: { type: String, default: '28px' },
  label: { type: String, default: '' }
})
const failed = ref(false)
const attempt = ref(0)
watch(() => props.src, () => { failed.value = false; attempt.value = 0 })

// รูปที่เพิ่งอัปโหลดใน Drive อาจยังโหลดไม่ได้ทันที — ลองใหม่อีก 3 ครั้ง (2, 4, 8 วินาที)
const url = computed(() => {
  if (!attempt.value || props.src.startsWith('data:')) return props.src
  return props.src + (props.src.includes('?') ? '&' : '?') + 'r=' + attempt.value
})
function onError () {
  if (attempt.value >= 3) { failed.value = true; return }
  const n = attempt.value + 1
  setTimeout(() => { attempt.value = n }, 1000 * 2 ** n)
}
const ratioNum = computed(() => {
  const [a, b] = props.ratio.split('/').map(Number)
  return b ? a / b : 1
})
</script>

<style scoped lang="scss">
.entity-image {
  border-radius: 6px;
  overflow: hidden;
  flex: none;
}
.entity-image__ph {
  width: 100%;
  height: 100%;
  color: rgba(128, 128, 128, .7);
  background: repeating-linear-gradient(45deg, rgba(128,128,128,.08) 0 8px, rgba(128,128,128,.14) 8px 16px);
  border: 1px dashed rgba(128, 128, 128, .45);
  border-radius: 6px;
  text-align: center;
  padding: 6px;
  line-height: 1.4;
}
</style>

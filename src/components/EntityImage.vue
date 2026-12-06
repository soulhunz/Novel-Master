<template>
  <div class="entity-image" :class="{ zoomable: canZoom }" :style="{ width, aspectRatio: ratio }" @click="onClick">
    <img v-if="src && !failed" :key="attempt" :src="url" class="entity-image__img" :style="imgStyle"
      referrerpolicy="no-referrer" draggable="false" alt="" @error="onError" @load="emit('load', $event)">
    <div v-else class="entity-image__ph column flex-center">
      <q-icon :name="icon" :size="iconSize" />
      <div v-if="label" class="text-caption q-mt-xs">{{ label }}</div>
    </div>
    <ImageLightbox v-if="zoomable" v-model="lightbox" :src="src" :caption="caption" />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { splitFrame } from '@/utils/image'
import ImageLightbox from './ImageLightbox.vue'

const props = defineProps({
  src: { type: String, default: '' },
  width: { type: String, default: '72px' },
  ratio: { type: String, default: '3 / 4' },
  icon: { type: String, default: 'image' },
  iconSize: { type: String, default: '28px' },
  label: { type: String, default: '' },
  // กรอบการแสดงผล { z, x, y } — ถ้าไม่ส่งมา ใช้ค่าจากท้าย src ("#f=z,x,y")
  frame: { type: Object, default: null },
  // คลิกเพื่อดูรูปเต็ม
  zoomable: { type: Boolean, default: false },
  caption: { type: String, default: '' }
})
const emit = defineEmits(['load', 'empty-click'])
const failed = ref(false)
const attempt = ref(0)
const parts = computed(() => splitFrame(props.src))
watch(() => parts.value.url, () => { failed.value = false; attempt.value = 0 })

// รูปที่เพิ่งอัปโหลดใน Drive อาจยังโหลดไม่ได้ทันที — ลองใหม่อีก 3 ครั้ง (2, 4, 8 วินาที)
const url = computed(() => {
  const u = parts.value.url
  if (!attempt.value || u.startsWith('data:')) return u
  return u + (u.includes('?') ? '&' : '?') + 'r=' + attempt.value
})
const lightbox = ref(false)
const canZoom = computed(() => props.zoomable && !!props.src && !failed.value)
function onClick () {
  if (canZoom.value) lightbox.value = true
  else if (!props.src || failed.value) emit('empty-click')
}
defineExpose({ openFull: () => { if (canZoom.value) lightbox.value = true } })

function onError () {
  if (attempt.value >= 3) { failed.value = true; return }
  const n = attempt.value + 1
  setTimeout(() => { attempt.value = n }, 1000 * 2 ** n)
}

// object-position + scale รอบจุดเดียวกัน → จุดโฟกัส (x, y) อยู่กับที่ตอนซูม
const imgStyle = computed(() => {
  const f = props.frame || parts.value.frame
  if (!f) return null
  const pos = `${f.x}% ${f.y}%`
  return { objectPosition: pos, transformOrigin: pos, transform: f.z !== 1 ? `scale(${f.z})` : null }
})
</script>

<style scoped lang="scss">
.entity-image {
  position: relative;
  border-radius: 6px;
  overflow: hidden;
  flex: none;
  &.zoomable { cursor: zoom-in; }
}
.entity-image__img {
  position: absolute; inset: 0;
  width: 100%; height: 100%;
  object-fit: cover;
  display: block;
  user-select: none;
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

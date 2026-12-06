<template>
  <!-- ดูรูปเต็ม: แสดงไฟล์ทั้งภาพ (ไม่ตัดกรอบ/ไม่ซูม) · คลิกที่ว่างหรือ Esc เพื่อปิด -->
  <q-dialog v-model="open" maximized transition-show="fade" transition-hide="fade">
    <div class="lightbox" @click.self="open = false">
      <q-spinner v-if="loading" size="40px" color="grey-5" class="lightbox__spinner" />
      <img :src="url" alt="" referrerpolicy="no-referrer" class="lightbox__img" :class="{ loading }"
        @load="loading = false" @error="onError" @click="open = false">
      <div v-if="caption" class="lightbox__caption">{{ caption }}</div>
      <q-btn round flat icon="close" color="white" class="lightbox__close" @click="open = false" />
      <q-btn round flat icon="open_in_new" color="white" class="lightbox__open" :href="url" target="_blank" rel="noopener">
        <q-tooltip>เปิดรูปในแท็บใหม่</q-tooltip>
      </q-btn>
    </div>
  </q-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { fullImageUrl, splitFrame } from '@/utils/image'

const open = defineModel({ type: Boolean, default: false })
const props = defineProps({
  src: { type: String, default: '' },
  caption: { type: String, default: '' }
})
const loading = ref(true)
const fallback = ref(false)
// ไฟล์ขนาดจริง — ถ้าโหลดไม่ได้ ใช้ลิงก์เดิม (ขนาดที่แสดงในหน้า)
const url = computed(() => fallback.value ? splitFrame(props.src).url : fullImageUrl(props.src))
watch(() => [props.src, open.value], () => { loading.value = true; fallback.value = false })
function onError () {
  if (!fallback.value) fallback.value = true
  else loading.value = false
}
</script>

<style scoped lang="scss">
.lightbox {
  position: relative; width: 100vw; height: 100vh;
  display: flex; align-items: center; justify-content: center;
  background: rgba(0, 0, 0, .92); padding: 48px 16px;
}
.lightbox__img {
  max-width: 100%; max-height: 100%; object-fit: contain; display: block;
  border-radius: 4px; cursor: zoom-out; user-select: none;
  &.loading { opacity: 0; }
}
.lightbox__spinner { position: absolute; }
.lightbox__caption {
  position: absolute; left: 0; right: 0; bottom: 12px; text-align: center;
  color: rgba(255, 255, 255, .85); font-size: 14px;
}
.lightbox__close { position: absolute; top: 8px; right: 8px; }
.lightbox__open { position: absolute; top: 8px; right: 56px; }
</style>

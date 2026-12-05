<template>
  <q-dialog :model-value="modelValue" persistent @update:model-value="v => !v && $emit('cancel')">
    <q-card class="frame-editor">
      <q-card-section class="row items-center no-wrap q-pb-sm">
        <div class="col">
          <div class="text-h6">ปรับการแสดงผลรูป</div>
          <div class="text-caption text-grey">ลากเพื่อเลื่อน · เลื่อนลูกกลิ้งหรือใช้แถบด้านล่างเพื่อซูม — ไฟล์จริงบันทึกเป็นขนาดเต็ม{{ sizeText }}</div>
        </div>
        <q-btn flat round dense icon="close" @click="$emit('cancel')" />
      </q-card-section>

      <q-card-section class="row q-col-gutter-lg items-start">
        <!-- พื้นที่ลาก -->
        <div class="col-12 col-sm-auto column items-center">
          <div ref="stage" class="frame-stage" :class="{ dragging }"
            @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @wheel.prevent="onWheel">
            <EntityImage :src="src" :frame="frame" width="280px" @load="onLoad" />
            <div class="frame-grid" />
          </div>
          <div class="row items-center no-wrap q-mt-md" style="width: 280px">
            <q-icon name="zoom_out" size="20px" class="q-mr-sm" />
            <q-slider v-model="zoom" :min="1" :max="6" :step="0.01" color="clay" class="col" />
            <q-icon name="zoom_in" size="20px" class="q-ml-sm" />
          </div>
          <div class="text-caption text-grey">ซูม {{ zoom.toFixed(2) }}×</div>
        </div>

        <!-- ตัวอย่างตามขนาดที่ใช้ในเว็บ -->
        <div class="col">
          <div class="field-label q-mb-sm">ตัวอย่างในหน้าเว็บ</div>
          <div class="row items-end q-gutter-md">
            <div class="column items-center">
              <EntityImage :src="src" :frame="frame" width="150px" />
              <div class="text-caption text-grey q-mt-xs">หน้ารายละเอียด</div>
            </div>
            <div class="column items-center">
              <EntityImage :src="src" :frame="frame" width="64px" />
              <div class="text-caption text-grey q-mt-xs">ตาราง</div>
            </div>
            <div class="column items-center">
              <EntityImage :src="src" :frame="frame" width="40px" />
              <div class="text-caption text-grey q-mt-xs">การ์ด</div>
            </div>
          </div>
        </div>
      </q-card-section>

      <q-card-actions align="right" class="q-px-md q-pb-md">
        <q-btn flat no-caps icon="restart_alt" label="รีเซ็ต" @click="reset" />
        <q-space />
        <q-btn flat no-caps label="ยกเลิก" @click="$emit('cancel')" />
        <q-btn unelevated no-caps color="clay" icon="check" :label="saveLabel" @click="$emit('save', frameString(frame))" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import EntityImage from './EntityImage.vue'
import { parseFrame, frameString } from '@/utils/image'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  src: { type: String, default: '' },
  initial: { type: String, default: '' }, // "z,x,y"
  saveLabel: { type: String, default: 'บันทึก' }
})
defineEmits(['save', 'cancel', 'update:modelValue'])

const frame = reactive(parseFrame(props.initial))
const reset = () => Object.assign(frame, parseFrame(''))
watch(() => [props.modelValue, props.initial], () => { if (props.modelValue) Object.assign(frame, parseFrame(props.initial)) })

const zoom = computed({ get: () => frame.z, set: v => { frame.z = v } })

// ขนาดจริงของรูป (ใช้คำนวณระยะลาก)
const natural = ref(null)
function onLoad (e) { natural.value = { w: e.target.naturalWidth, h: e.target.naturalHeight } }
// แสดงขนาดเฉพาะไฟล์ใหม่ (รูปเดิมใน Drive ที่โหลดมาเป็นแค่ขนาดสำหรับแสดงผล)
const sizeText = computed(() => natural.value && props.src.startsWith('data:') ? ` (${natural.value.w}×${natural.value.h})` : '')

const stage = ref(null)
const dragging = ref(false)
let last = null
function onDown (e) {
  dragging.value = true
  last = { x: e.clientX, y: e.clientY }
  e.currentTarget.setPointerCapture?.(e.pointerId)
}
function onMove (e) {
  if (!dragging.value || !last) return
  const dx = e.clientX - last.x
  const dy = e.clientY - last.y
  last = { x: e.clientX, y: e.clientY }
  const box = stage.value.getBoundingClientRect()
  // ขนาดรูปที่แสดงจริง (object-fit: cover × ซูม) → ส่วนที่ล้นกรอบ = ระยะที่เลื่อนได้
  let rw = box.width; let rh = box.height
  if (natural.value) {
    const s = Math.max(box.width / natural.value.w, box.height / natural.value.h)
    rw = natural.value.w * s; rh = natural.value.h * s
  }
  const spanX = Math.max(rw * frame.z - box.width, box.width * 0.2)
  const spanY = Math.max(rh * frame.z - box.height, box.height * 0.2)
  frame.x = clamp(frame.x - dx / spanX * 100, 0, 100)
  frame.y = clamp(frame.y - dy / spanY * 100, 0, 100)
}
function onUp () { dragging.value = false; last = null }
function onWheel (e) { frame.z = clamp(frame.z * Math.exp(-e.deltaY * 0.0015), 1, 6) }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
</script>

<style scoped lang="scss">
.frame-editor { width: 640px; max-width: 95vw; border-radius: 14px; }
.frame-stage {
  position: relative; cursor: grab; touch-action: none; border-radius: 6px;
  outline: 1px solid var(--line);
  &.dragging { cursor: grabbing; }
}
.frame-grid {
  position: absolute; inset: 0; pointer-events: none; border-radius: 6px;
  background:
    linear-gradient(to right, transparent calc(33.33% - .5px), rgba(255,255,255,.25) calc(33.33% - .5px) calc(33.33% + .5px), transparent calc(33.33% + .5px) calc(66.66% - .5px), rgba(255,255,255,.25) calc(66.66% - .5px) calc(66.66% + .5px), transparent calc(66.66% + .5px)),
    linear-gradient(to bottom, transparent calc(33.33% - .5px), rgba(255,255,255,.25) calc(33.33% - .5px) calc(33.33% + .5px), transparent calc(33.33% + .5px) calc(66.66% - .5px), rgba(255,255,255,.25) calc(66.66% - .5px) calc(66.66% + .5px), transparent calc(66.66% + .5px));
}
</style>

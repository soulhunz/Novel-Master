<template>
  <div class="char-gallery">
    <!-- รูปที่เลือก: รูปหลัก/ร่างใน Drive แก้ได้ · รูปจากแท็บ Character_Images แก้ที่ชีต -->
    <ImageUploader v-if="current.slot !== null" ref="uploader" :key="id + '|' + current.key" :id="id"
      :src="current.src" :icon="icon" :variant="current.slot" :frame="current.frame" :caption="caption" @saved="onSaved" />
    <EntityImage v-else :src="current.src" :icon="icon" width="200px" icon-size="48px" zoomable :caption="caption" />

    <div class="gallery-caption">
      <span class="text-weight-medium">{{ current.name }}</span>
      <q-btn v-if="current.slot && uploadEnabled" flat round dense size="xs" icon="delete_outline" class="q-ml-xs" @click="remove">
        <q-tooltip>ลบร่างนี้ (ย้ายลงถังขยะ Drive)</q-tooltip>
      </q-btn>
      <div v-if="current.plot || current.note" class="text-caption text-grey">
        <LinkedText v-if="current.plot" :text="current.plot" /><span v-if="current.plot && current.note"> · </span>{{ current.note }}
      </div>
    </div>

    <!-- รูป/ร่างทั้งหมด -->
    <div v-if="items.length > 1 || uploadEnabled" class="gallery-thumbs">
      <button v-for="it in items" :key="it.key" type="button" class="thumb" :class="{ active: it.key === current.key }"
        :title="it.name" @click="selected = it.key">
        <EntityImage :src="it.src" :icon="icon" width="44px" icon-size="16px" />
      </button>
      <button v-if="uploadEnabled" type="button" class="thumb thumb-add" title="เพิ่มร่าง / รูปใหม่" @click="addVariant">
        <q-icon name="add" size="20px" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useQuasar } from 'quasar'
import ImageUploader from './ImageUploader.vue'
import EntityImage from './EntityImage.vue'
import LinkedText from './LinkedText.vue'
import { characterImages, imageVariants } from '@/utils/image'
import { uploadEnabled, deleteImageVariant } from '@/services/uploadService'

const props = defineProps({
  id: { type: String, required: true },
  icon: { type: String, default: 'groups' }
})
const $q = useQuasar()
const uploader = ref(null)

const items = computed(() => characterImages(props.id))
const selected = ref('main')
watch(() => props.id, () => { selected.value = 'main' })
// ถ้าไม่มีรูปหลัก แต่มีร่างอื่น → เปิดร่างแรกที่มีรูป
watch(items, list => {
  if (!list.some(i => i.key === selected.value)) selected.value = 'main'
  if (selected.value === 'main' && !list[0].src) {
    const first = list.find(i => i.src)
    if (first) selected.value = first.key
  }
}, { immediate: true })
const current = computed(() => items.value.find(i => i.key === selected.value) || items.value[0])
const caption = computed(() => `${props.id} · ${current.value.name}`)

function addVariant () {
  $q.dialog({
    title: 'เพิ่มร่าง / รูปใหม่',
    message: 'ตั้งชื่อร่างหรือชื่อภาพ เช่น ร่างปลอกแขนตื่น, ชุดพิธีการ, วัยเด็ก',
    prompt: { model: '', type: 'text', isValid: v => !!v.trim() && !/[\\/:*?"<>|@#]/.test(v) },
    ok: { label: 'เลือกไฟล์รูป', color: 'clay', unelevated: true, noCaps: true },
    cancel: { label: 'ยกเลิก', flat: true, noCaps: true }
  }).onOk(async name => {
    name = name.trim()
    const exists = items.value.find(i => i.slot && i.slot.toUpperCase() === name.toUpperCase())
    if (exists) { selected.value = exists.key; await nextTick() }
    // ใช้ตัวอัปโหลดของรูปที่แสดงอยู่ แต่ส่งเป็นร่างใหม่
    if (current.value.slot === null) { selected.value = 'main'; await nextTick() }
    uploader.value?.pick(name)
  })
}

function onSaved ({ variant }) {
  selected.value = variant ? 'v:' + variant : 'main'
}

function remove () {
  const name = current.value.slot
  $q.dialog({ title: 'ลบร่างนี้?', message: `รูป "${name}" ของ ${props.id} จะถูกย้ายลงถังขยะ Google Drive (กู้คืนได้ภายใน 30 วัน)`, ok: { label: 'ลบ', color: 'negative', unelevated: true, noCaps: true }, cancel: { label: 'ยกเลิก', flat: true, noCaps: true } })
    .onOk(async () => {
      try {
        const res = await uploader.value.withKey(key => deleteImageVariant(props.id, name, key))
        if (!res) return
        if (!res.ok) throw new Error(res.error === 'invalid image' ? 'Apps Script ยังเป็นเวอร์ชันเก่า — ต้อง deploy v1.7.0 ก่อน' : res.error)
        const key = props.id.toUpperCase()
        imageVariants[key] = (imageVariants[key] || []).filter(v => v.name !== name)
        selected.value = 'main'
        $q.notify({ type: 'positive', message: `ลบร่าง ${name} แล้ว`, timeout: 1500 })
      } catch (e) {
        $q.notify({ type: 'negative', message: `ลบไม่สำเร็จ: ${e.message}` })
      }
    })
}
</script>

<style scoped lang="scss">
.char-gallery { width: 200px; }
.gallery-caption { margin-top: 6px; font-size: 13px; line-height: 1.4; }
.gallery-thumbs { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.thumb {
  padding: 0; border: 2px solid transparent; border-radius: 8px; background: none; cursor: pointer;
  line-height: 0;
  &.active { border-color: var(--q-clay, #c08a6a); }
  &:hover:not(.active) { border-color: var(--line); }
}
.thumb-add {
  width: 48px; height: 63px; display: flex; align-items: center; justify-content: center;
  border: 1px dashed rgba(128, 128, 128, .5); color: var(--text-2);
}
</style>

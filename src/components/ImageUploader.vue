<template>
  <div class="image-uploader">
    <EntityImage :src="src" :icon="icon" :width="width" icon-size="48px"
      :label="uploadEnabled ? 'คลิกหรือลากรูปมาวาง' : 'พื้นที่สำหรับรูป'" />
    <div
      v-if="uploadEnabled"
      class="image-uploader__overlay" :class="{ dragging, busy }"
      @click="pick" @dragover.prevent="dragging = true" @dragleave="dragging = false" @drop.prevent="onDrop"
    >
      <q-spinner v-if="busy" size="36px" />
      <div v-else class="column items-center">
        <q-icon name="photo_camera" size="28px" />
        <div class="text-caption q-mt-xs">{{ src ? 'เปลี่ยนรูป' : 'อัปโหลดรูป' }}</div>
      </div>
    </div>
    <input ref="input" type="file" accept="image/*" hidden @change="onFile" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useQuasar } from 'quasar'
import EntityImage from './EntityImage.vue'
import { driveImages, previewImages } from '@/utils/image'
import { uploadEnabled, resizeImage, uploadImage, getUploadKey, setUploadKey } from '@/services/uploadService'

const props = defineProps({
  id: { type: String, required: true },
  src: { type: String, default: '' },
  icon: { type: String, default: 'image' },
  width: { type: String, default: '200px' }
})

const $q = useQuasar()
const input = ref(null)
const busy = ref(false)
const dragging = ref(false)

// ขอรหัสก่อนเปิดหน้าต่างเลือกไฟล์ — คนที่ไม่มีรหัสจะไม่ได้เลือกไฟล์เลย
async function pick () {
  if (busy.value) return
  if (getUploadKey() || await askKey()) input.value?.click()
}
function onFile (e) { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f) }
function onDrop (e) { dragging.value = false; const f = e.dataTransfer.files?.[0]; if (f) upload(f) }

function askKey (wrong = false) {
  return new Promise(resolve => {
    $q.dialog({
      title: 'ใส่รหัสเพื่ออัปโหลดรูป',
      message: wrong ? 'รหัสไม่ถูกต้อง ลองใหม่อีกครั้ง' : 'เฉพาะผู้ที่มีรหัสเท่านั้นที่อัปโหลดรูปได้ (เบราว์เซอร์นี้จะจำรหัสไว้)',
      prompt: { model: '', type: 'password', isValid: v => !!v },
      cancel: true
    }).onOk(v => { setUploadKey(v); resolve(v) }).onCancel(() => resolve(null))
  })
}

async function upload (file) {
  if (!file.type.startsWith('image/')) {
    $q.notify({ type: 'negative', message: 'กรุณาเลือกไฟล์รูปภาพ' })
    return
  }
  let key = getUploadKey() || await askKey()
  if (!key) return
  busy.value = true
  try {
    const data = await resizeImage(file)
    let res = await uploadImage(props.id, data, key)
    if (res.error === 'unauthorized') {
      setUploadKey('')
      key = await askKey(true)
      if (!key) return
      res = await uploadImage(props.id, data, key)
    }
    if (!res.ok) throw new Error(res.error || 'upload failed')
    previewImages[res.id] = data // แสดงรูปที่เพิ่งอัปโหลดทันที (จากไฟล์ในเครื่อง)
    driveImages[res.id] = res.fileId
    $q.notify({ type: 'positive', message: `อัปโหลดรูป ${res.id} แล้ว`, timeout: 1500 })
  } catch (e) {
    $q.notify({ type: 'negative', message: `อัปโหลดไม่สำเร็จ: ${e.message}` })
  } finally {
    busy.value = false
  }
}
</script>

<style scoped lang="scss">
.image-uploader { position: relative; display: inline-block; }
.image-uploader__overlay {
  position: absolute; inset: 0; border-radius: 6px; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  color: #fff; background: rgba(0, 0, 0, .45);
  opacity: 0; transition: opacity .15s;
  &:hover, &.dragging, &.busy { opacity: 1; }
}
</style>

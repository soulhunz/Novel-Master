<template>
  <div class="image-uploader">
    <EntityImage :src="src" :icon="icon" :width="width" icon-size="48px"
      :label="uploadEnabled ? 'คลิกหรือลากรูปมาวาง' : 'พื้นที่สำหรับรูป'" />
    <div
      v-if="uploadEnabled"
      class="image-uploader__overlay" :class="{ dragging, busy }"
      @click="pick()" @dragover.prevent="dragging = true" @dragleave="dragging = false" @drop.prevent="onDrop"
    >
      <q-spinner v-if="busy" size="36px" />
      <div v-else class="column items-center q-gutter-sm">
        <q-btn unelevated dense no-caps size="sm" color="dark" icon="photo_camera"
          :label="src ? 'เปลี่ยนรูป' : 'อัปโหลดรูป'" @click.stop="pick()" />
        <q-btn v-if="src" unelevated dense no-caps size="sm" color="dark" icon="crop"
          label="ปรับตำแหน่ง" @click.stop="editFrame" />
      </div>
    </div>
    <input ref="input" type="file" accept="image/*" hidden @change="onFile" />

    <ImageFrameEditor v-model="editor.open" :src="editor.src" :initial="editor.initial" :save-label="editor.saveLabel"
      @save="onEditorSave" @cancel="editor.open = false" />
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useQuasar } from 'quasar'
import EntityImage from './EntityImage.vue'
import ImageFrameEditor from './ImageFrameEditor.vue'
import { driveImages, previewImages, imageFrames, imageVariants, splitFrame } from '@/utils/image'
import { uploadEnabled, resizeImage, uploadImage, saveImageFrame, getUploadKey, setUploadKey, fetchScriptVersion } from '@/services/uploadService'

const props = defineProps({
  id: { type: String, required: true },
  src: { type: String, default: '' },
  icon: { type: String, default: 'image' },
  width: { type: String, default: '200px' },
  // ชื่อร่าง ('' = รูปหลัก) และกรอบปัจจุบันของรูปนี้
  variant: { type: String, default: '' },
  frame: { type: String, default: '' }
})
const emit = defineEmits(['saved'])

const $q = useQuasar()
const input = ref(null)
const busy = ref(false)
const dragging = ref(false)
// mode: 'upload' = รูปใหม่ (ยังไม่ส่ง) / 'frame' = ปรับกรอบรูปเดิม ; variant = ร่างที่กำลังทำ
const editor = reactive({ open: false, mode: 'upload', src: '', initial: '', saveLabel: '', variant: '' })
let target = '' // ร่างที่จะอัปโหลดรอบนี้ (pick('ชื่อร่างใหม่') ใช้ตอนเพิ่มร่าง)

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
const ensureKey = async () => getUploadKey() || await askKey()

let versionCheck = null
const num = v => (v || '0').split('.').reduce((a, n) => a * 1000 + Number(n || 0), 0)
const supportsVariants = () => (versionCheck ||= fetchScriptVersion().then(v => num(v) >= num('1.7.0')))

// ขอรหัสก่อนเปิดหน้าต่างเลือกไฟล์ — คนที่ไม่มีรหัสจะไม่ได้เลือกไฟล์เลย
async function pick (variant = null) {
  if (busy.value) return
  target = variant ?? props.variant
  // สคริปต์เก่า (< 1.7.0) ไม่รู้จักร่าง → จะเขียนทับรูปหลัก จึงไม่ให้อัปโหลดร่าง
  if (target && !await supportsVariants()) {
    $q.notify({ type: 'warning', message: 'ต้อง deploy Apps Script v1.7.0 ก่อน จึงจะเพิ่มร่าง/รูปเพิ่มเติมได้' })
    return
  }
  if (await ensureKey()) input.value?.click()
}
function onFile (e) { const f = e.target.files?.[0]; e.target.value = ''; if (f) prepare(f) }
async function onDrop (e) {
  dragging.value = false
  const f = e.dataTransfer.files?.[0]
  target = props.variant
  if (f && await ensureKey()) prepare(f)
}

// เลือกไฟล์แล้ว → เปิดหน้าปรับตำแหน่ง/ซูม ก่อนอัปโหลด
async function prepare (file) {
  if (!file.type.startsWith('image/')) {
    $q.notify({ type: 'negative', message: 'กรุณาเลือกไฟล์รูปภาพ' })
    return
  }
  busy.value = true
  try {
    const data = await resizeImage(file)
    Object.assign(editor, { open: true, mode: 'upload', src: data, initial: '', saveLabel: 'อัปโหลด', variant: target })
  } catch (e) {
    $q.notify({ type: 'negative', message: `อ่านไฟล์รูปไม่สำเร็จ: ${e.message}` })
  } finally {
    busy.value = false
  }
}

// ปรับกรอบของรูปที่อัปโหลดไว้แล้ว (ไม่ต้องอัปโหลดใหม่)
async function editFrame () {
  if (busy.value || !await ensureKey()) return
  Object.assign(editor, { open: true, mode: 'frame', src: splitFrame(props.src).url, initial: props.frame, saveLabel: 'บันทึก', variant: props.variant })
}

async function onEditorSave (frame) {
  editor.open = false
  busy.value = true
  const variant = editor.variant
  try {
    const res = await withKey(key => editor.mode === 'upload'
      ? uploadImage(props.id, editor.src, key, frame, variant)
      : saveImageFrame(props.id, frame, key, variant))
    if (!res) return
    if (!res.ok) {
      throw new Error(res.error === 'invalid image' && editor.mode === 'frame'
        ? 'Apps Script ยังเป็นเวอร์ชันเก่า — ต้อง deploy เวอร์ชันล่าสุดก่อน'
        : res.error || 'upload failed')
    }
    const id = res.id
    const name = res.variant ?? variant
    if (variant && res.variant === undefined) {
      throw new Error('Apps Script ยังเป็นเวอร์ชันเก่า (ยังไม่รองรับหลายร่าง) — ต้อง deploy v1.7.0 ก่อน รูปถูกบันทึกเป็นรูปหลักแทน')
    }
    if (!name) {
      if (editor.mode === 'upload') { previewImages[id] = editor.src; driveImages[id] = res.fileId }
      if (frame) imageFrames[id] = frame
      else delete imageFrames[id]
    } else {
      // อัปเดตรายการร่างทันที ไม่ต้องรอโหลดใหม่
      const list = imageVariants[id] ||= []
      let v = list.find(x => x.name.toUpperCase() === name.toUpperCase())
      if (!v) { v = { name, fileId: res.fileId, frame: '' }; list.push(v) }
      if (editor.mode === 'upload') { v.fileId = res.fileId; previewImages[id + '@' + name] = editor.src }
      v.frame = frame || ''
    }
    emit('saved', { variant: name })
    $q.notify({ type: 'positive', message: editor.mode === 'upload' ? `อัปโหลดรูป ${id}${name ? ' · ' + name : ''} แล้ว` : `บันทึกตำแหน่งรูป ${id}${name ? ' · ' + name : ''} แล้ว`, timeout: 1500 })
  } catch (e) {
    $q.notify({ type: 'negative', message: `บันทึกไม่สำเร็จ: ${e.message}` })
  } finally {
    busy.value = false
  }
}

// เรียก API ด้วยรหัสที่จำไว้ — ถ้ารหัสผิด ถามใหม่แล้วลองอีกครั้ง
async function withKey (call) {
  let key = await ensureKey()
  if (!key) return null
  let res = await call(key)
  if (res.error === 'unauthorized') {
    setUploadKey('')
    key = await askKey(true)
    if (!key) return null
    res = await call(key)
  }
  return res
}

defineExpose({ pick, withKey })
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

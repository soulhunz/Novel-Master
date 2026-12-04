<template>
  <span class="pre-wrap">
    <template v-for="(part, i) in parts" :key="i">
      <template v-if="part.link">
        <template v-if="part.name">{{ part.name }} (</template><span
          class="id-link" @click.stop="openId(part.id)"
        >{{ part.id }}<q-tooltip>{{ part.tip }}</q-tooltip></span><template v-if="part.name">)</template>
      </template>
      <template v-else>{{ part.text }}</template>
    </template>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { ID_PATTERN, SHEETS } from '@/config/sheets'
import { useNovelData } from '@/composables/useNovelData'
import { useDetail } from '@/composables/useDetail'
import { entityName, shortName } from '@/utils/names'

const props = defineProps({ text: { type: String, default: '' } })
const { idIndex } = useNovelData()
const { openId } = useDetail()

// แสดงรหัสเป็น "ชื่อ (ID)"
// - ถ้าข้อความเขียนชื่อไว้แล้วในรูป "ชื่อ (ID)" → ลิงก์เฉพาะ ID ไม่แสดงชื่อซ้ำ
// - ถ้าเขียน "ID (ชื่อ)" หรือ "ID ชื่อ" → จัดใหม่เป็น "ชื่อ (ID)"
// - ถ้ามีแค่ ID → เติมชื่อจากข้อมูลให้
const parts = computed(() => {
  const text = props.text || ''
  const out = []
  const re = new RegExp(ID_PATTERN.source, 'g')
  let last = 0
  let m
  while ((m = re.exec(text))) {
    const id = m[0]
    const hit = idIndex.value.get(id)
    if (!hit) continue
    let start = m.index
    let end = start + id.length
    const before = text.slice(last, start)
    const after = text.slice(end)
    const def = SHEETS[hit.key]
    const full = entityName(hit)
    const short = shortName(full)
    const tip = `${def.label}: ${full}`

    let name = short
    let pre = before
    if (/\(\s*$/.test(before) && /^\s*\)/.test(after) && before.replace(/\(\s*$/, '').trim()) {
      name = '' // มีชื่ออยู่ก่อนหน้าแล้ว
    } else {
      const paren = after.match(/^\s*\(([^()]*)\)/)
      const plain = short && after.match(new RegExp('^\\s+' + short.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
      if (paren) { name = paren[1].trim(); end += paren[0].length } else if (plain) { end += plain[0].length }
    }
    if (pre) out.push({ text: pre })
    out.push({ link: true, id, name, tip })
    last = end
    re.lastIndex = end
  }
  if (last < text.length) out.push({ text: text.slice(last) })
  return out
})
</script>

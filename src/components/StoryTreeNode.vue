<template>
  <!-- โหนดข้อมูลใน Tree แนวนอน: คลิกเพื่อแตกลูกออกไปทางขวาได้เรื่อยๆ จนกว่าข้อมูลจะหมด -->
  <div class="ht-branch">
    <div class="ht-item">
      <div class="ht-node ht-data" :class="[node.kind, { open, leaf: !expandable }]" @click="onClick">
        <div class="col" style="min-width: 0">
          <div v-if="node.label" class="ht-data__label">
            <q-icon v-if="node.icon" :name="node.icon" size="14px" class="q-mr-xs" />{{ node.label }}
            <span v-if="node.count" class="ht-data__count">{{ node.count }}</span>
          </div>
          <div v-if="node.text" class="ht-data__text" :class="{ 'clamp-4': expandable }">{{ node.text }}</div>
          <div v-if="node.sub" class="ht-data__sub">{{ node.sub }}</div>
        </div>
        <q-btn v-if="node.url" flat round dense size="sm" color="clay" icon="open_in_new" :href="node.url" target="_blank" rel="noopener" @click.stop />
        <q-icon v-else-if="expandable" :name="open ? 'chevron_left' : 'chevron_right'" size="18px" class="text-grey q-ml-xs" />
      </div>
      <div v-if="open && kids.length" class="ht-children">
        <StoryTreeNode v-for="k in kids" :key="k.key" :node="k" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

defineOptions({ name: 'StoryTreeNode' })
const props = defineProps({
  // { key, kind, icon, label, text, sub, url, count, children: () => node[] }
  node: { type: Object, required: true }
})
const open = ref(false)
// สร้างลูกตอนเปิดครั้งแรก (ข้อมูลลึกได้ไม่จำกัด จึงไม่สร้างล่วงหน้า)
const kids = computed(() => open.value ? (props.node.children?.() || []) : [])
const expandable = computed(() => !!props.node.children && props.node.hasChildren !== false)
function onClick () {
  if (props.node.url) { window.open(props.node.url, '_blank', 'noopener'); return }
  if (expandable.value) open.value = !open.value
}
</script>

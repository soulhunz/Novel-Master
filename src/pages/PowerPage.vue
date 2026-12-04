<template>
  <q-page padding>
    <div class="page-title q-mb-md">
      <q-icon name="bolt" color="steel" class="q-mr-sm" />ระบบพลัง
    </div>

    <div v-for="(sec, si) in sections" :key="si" class="q-mb-xl">
      <div class="text-h6">{{ sec.title.th }}</div>
      <div class="text-caption text-grey q-mb-sm">{{ sec.title.en }}</div>
      <q-markup-table flat bordered wrap-cells>
        <thead>
          <tr><th v-for="(h, i) in sec.headers" :key="i" class="text-left">{{ h.th }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="(r, ri) in sec.rows" :key="ri">
            <td v-for="(c, ci) in r" :key="ci" :class="ci === 0 ? 'text-weight-bold' : ''">
              <LinkedText :text="c" />
            </td>
          </tr>
        </tbody>
      </q-markup-table>
    </div>
  </q-page>
</template>

<script setup>
import { useNovelData } from '@/composables/useNovelData'
import LinkedText from '@/components/LinkedText.vue'

const { powerSections: sections } = useNovelData()
</script>

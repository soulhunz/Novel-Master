<template>
  <q-page padding>
    <div class="page-title q-mb-md">
      <q-icon name="auto_stories" color="clay" class="q-mr-sm" />นิยาย
      <span class="page-sub">· Novels ({{ novels.length }})</span>
    </div>

    <NovelSetupHelp v-if="!hasSetup && !state.loading" />

    <div class="row q-col-gutter-md">
      <div v-for="n in novels" :key="n.id" class="col-12 col-sm-6 col-lg-4">
        <q-card flat bordered class="entity-card" @click="$router.push(`/novel/${n.id}`)">
          <q-card-section class="row no-wrap q-gutter-md">
            <EntityImage :src="rowImage(n, novelHeaders)" icon="auto_stories" width="84px" icon-size="30px" />
            <div class="col">
              <div class="field-label">{{ n.id }}</div>
              <div class="text-h6 text-weight-medium">{{ n.cells[NV.title] }}</div>
              <div class="q-gutter-xs q-mt-xs">
                <q-badge v-if="n.cells[NV.genre]" outline color="clay" :label="n.cells[NV.genre]" />
                <q-badge v-if="n.cells[NV.status]" class="soft-badge" :label="n.cells[NV.status]" />
                <q-badge class="soft-badge" :label="`${plotCount(n.id)} รายการโครงเรื่อง`" />
              </div>
              <div class="text-body2 q-mt-sm ellipsis-3-lines">{{ n.cells[NV.synopsis] }}</div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { useNovelData } from '@/composables/useNovelData'
import { useNovels, NV } from '@/composables/useNovels'
import { rowImage } from '@/utils/image'
import EntityImage from '@/components/EntityImage.vue'
import NovelSetupHelp from '@/components/NovelSetupHelp.vue'

const { state } = useNovelData()
const { novels, novelHeaders, hasSetup, plotCount } = useNovels()
</script>

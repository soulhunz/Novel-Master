<template>
  <q-page padding>
    <div class="page-title q-mb-md">
      <q-icon name="auto_stories" color="clay" class="q-mr-sm" />นิยาย
      <span class="page-sub">· Novels ({{ novels.length }})</span>
    </div>

    <NovelSetupHelp v-if="!hasSetup && !state.loading" />

    <div class="row q-col-gutter-md">
      <div v-for="n in novels" :key="n.id" class="col-12 col-sm-6 col-lg-4">
        <router-link :to="{ name: 'novel', params: { id: n.id } }" class="novel-link">
          <q-card flat bordered class="entity-card full-height">
            <q-card-section class="novel-card">
              <EntityImage :src="rowImage(n, novelHeaders)" icon="auto_stories" width="72px" ratio="2 / 3" icon-size="26px" />
              <div class="novel-content">
                <div class="field-label">{{ n.id }}</div>
                <div class="novel-title ellipsis-2-lines" :title="n.cells[NV.title]">{{ n.cells[NV.title] }}</div>
                <div class="novel-meta">
                  <q-badge v-if="n.cells[NV.genre]" outline color="clay" :title="n.cells[NV.genre]">
                    <span class="ellipsis">{{ n.cells[NV.genre] }}</span>
                  </q-badge>
                  <div class="novel-status">
                    <q-badge v-if="n.cells[NV.status]" class="soft-badge" :title="n.cells[NV.status]">
                      <span class="ellipsis">{{ n.cells[NV.status] }}</span>
                    </q-badge>
                    <q-badge class="soft-badge" :label="`${plotCount(n.id)} รายการโครงเรื่อง`" />
                  </div>
                </div>
                <div v-if="n.cells[NV.synopsis]" class="text-body2 q-mt-sm ellipsis-2-lines novel-synopsis">{{ n.cells[NV.synopsis] }}</div>
              </div>
            </q-card-section>
          </q-card>
        </router-link>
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

<style scoped>
.novel-link {
  display: block;
  height: 100%;
  color: inherit;
  text-decoration: none;
}

.novel-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 12px;
  padding: 12px;
}

.novel-title {
  font-size: 1.05rem;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.novel-meta {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: start;
  gap: 4px;
  margin-top: 6px;
}

.novel-meta .q-badge {
  min-width: 0;
  max-width: 100%;
}

.novel-status {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
}

.novel-synopsis {
  overflow-wrap: anywhere;
}
</style>

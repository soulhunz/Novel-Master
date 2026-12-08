<template>
  <div class="q-mt-md">
    <div v-if="usage" class="text-caption q-mb-sm" aria-live="polite">
      <span v-if="cacheHit">ใช้ผลที่บันทึกไว้ · </span>
      <span v-if="usage.input != null">Token เข้า {{ usage.input }} · </span>
      <span v-if="usage.output != null">Token ออก {{ usage.output }} · </span>
      <span v-if="usage.cached != null">Token ที่ผู้ให้บริการอ่านจากแคช {{ usage.cached }} · </span>
      <span v-if="usage.cost != null && usage.currency">ค่าใช้จ่าย {{ usage.cost }} {{ usage.currency }} · </span>
      <span>{{ cacheHit ? 'เวลาคำขอเดิม' : 'เวลาคำขอ' }} {{ (usage.latency / 1000).toFixed(1) }} วินาที</span>
    </div>
    <ul v-if="questions.length" class="q-pl-lg">
      <li v-for="question in questions" :key="question">{{ question }}</li>
    </ul>
    <div v-for="group in groups" :key="group.type" class="q-mb-md">
      <h2 class="text-subtitle1 text-weight-bold q-my-sm">{{ labels[group.type] }}</h2>
      <q-card v-for="issue in group.issues" :key="issue.issue_id" flat bordered class="q-mb-sm">
        <q-card-section>
          <div class="row items-center q-gutter-sm q-mb-sm">
            <q-badge outline :label="issue.source === 'rule' ? 'กฎในเครื่อง' : 'AI'" />
            <q-badge outline :label="severity[issue.severity]" />
            <q-badge outline :label="decisions[issue.decision || 'pending']" />
            <q-badge v-if="issue.verification === 'unverified'" outline color="warning" label="ยังไม่มีหลักฐานยืนยัน" />
          </div>
          <div v-if="issue.chapter || issue.scene_id || issue.line" class="text-caption">
            {{ [issue.chapter && 'บท ' + issue.chapter, issue.scene_id, issue.line && 'บรรทัด ' + issue.line].filter(Boolean).join(' · ') }}
          </div>
          <blockquote v-if="issue.quote" class="q-ma-none q-mb-sm">ข้อความเดิม — {{ issue.quote }}</blockquote>
          <div>{{ issue.reason }}</div>
          <div class="q-mt-xs text-weight-medium">ข้อเสนอ — {{ issue.suggestion }}</div>
          <q-expansion-item v-if="issue.evidence_refs.length" dense label="ดูหลักฐาน" icon="fact_check">
            <div v-for="id in issue.evidence_refs" :key="id" class="q-pa-sm source">
              <div class="text-caption">
                {{ sourceById[id]?.document }} · {{ sourceById[id]?.kind === 'canon' ? 'Canon' : 'Draft' }} · {{ id }} · รุ่น {{ sourceById[id]?.version }}
              </div>
              <div>{{ sourceById[id]?.quote }}</div>
            </div>
          </q-expansion-item>
          <q-input :model-value="issue.note || ''" dense outlined autogrow label="หมายเหตุผู้เขียน"
            :disable="disabled" maxlength="1000" class="q-mt-sm" @update:model-value="$emit('note', issue.issue_id, $event)" />
          <div class="row q-gutter-xs q-mt-xs">
            <q-btn flat dense label="ยอมรับข้อเสนอ" :disable="disabled || issue.decision === 'accepted'"
              @click="$emit('decide', issue.issue_id, 'accepted')" />
            <q-btn flat dense label="ปฏิเสธ" :disable="disabled || issue.decision === 'rejected'"
              @click="$emit('decide', issue.issue_id, 'rejected')" />
            <q-btn flat dense label="ขอวิเคราะห์ใหม่เฉพาะประเด็น" :disable="disabled || !canRetry"
              @click="$emit('reanalyze', issue)" />
          </div>
        </q-card-section>
      </q-card>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { ISSUE_TYPES as labels } from '@/services/aiAnalyst'

const props = defineProps({
  issues: Array, sources: Array, questions: Array, usage: Object,
  cacheHit: Boolean, disabled: Boolean, canRetry: Boolean
})
defineEmits(['note', 'decide', 'reanalyze'])

const severity = { low: 'เล็กน้อย', medium: 'ปานกลาง', high: 'สำคัญ' }
const decisions = { pending: 'รอตัดสินใจ', accepted: 'ยอมรับแล้ว', rejected: 'ปฏิเสธแล้ว' }
const sourceById = computed(() => Object.fromEntries(props.sources.map(source => [source.source_id, source])))
const groups = computed(() => Object.keys(labels)
  .map(type => ({ type, issues: props.issues.filter(issue => issue.type === type) }))
  .filter(group => group.issues.length))
</script>

<style scoped>
.source {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>

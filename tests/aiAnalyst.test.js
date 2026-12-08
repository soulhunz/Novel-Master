import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import test from 'node:test'
import { analysisKey, analystPrompt, localAnalysis, parseAnalysis, retrieveEvidence } from '../src/services/aiAnalyst.js'
import aiProxy from '../vite-plugins/aiProxy.js'

const scene = 'ชายชราถือไม้เท้าอยู่หน้าบ้านเด็กกำพร้า'
const location = { novel: 'NV01', chapter: '4', scene: 'NV01-V1-C04-SC02' }
const rules = { enabled: true, realName: 'ชื่อทดสอบ' }

test('checks the scoped weapon, name and address rules without changing the text', () => {
  const text = scene + '\nชื่อทดสอบเดินออกไป\nลูเซี่ยน: “ชายชรา, เดี๋ยวก่อน”'
  const report = localAnalysis(text, rules)
  assert.deepEqual(report.issues.map(issue => issue.evidence_refs[0]), ['rule:weapon', 'rule:name', 'rule:address'])
  assert.ok(report.issues.every(issue => issue.source === 'rule' && text.includes(issue.quote)))
  assert.equal(localAnalysis('ดาเคนถือไม้เท้า ส่วนชายชราเดินตาม', rules).issues.length, 0)
  assert.equal(localAnalysis('ชายชราใช้ไม้เท้าของดาเคน', rules).issues.length, 0)
  assert.equal(localAnalysis('ดาเคน: “ชื่อทดสอบอยู่ไหน”', rules).issues.length, 0)
  assert.equal(localAnalysis(scene, { ...rules, enabled: false }).issues.length, 0)
})

test('retrieves capped, versioned evidence with Canon first', () => {
  const raw = {
    characters: [['ID', 'Name'], ['CHAR-01', 'ชายชรา']],
    facts: [['ID', 'Character', 'Fact'], ['FACT-01', 'CHAR-01', 'Canon']],
    webScenes: [['ID', 'Text'], [location.scene, scene], ['NV01-V1-C04-SC01', 'ฉากก่อนหน้า']],
    draftStory02: [['ID', 'Text'], ...Array.from({ length: 8 }, (_, i) => ['DRAFT-' + i, scene])]
  }
  const evidence = retrieveEvidence(raw, {}, scene, location, 'economy', [])
  assert.equal(evidence.length, 4)
  assert.deepEqual(evidence.map(source => source.kind), ['canon', 'canon', 'draft', 'draft'])
  assert.ok(evidence.some(source => source.source_id.includes('SC01')))
  assert.ok(evidence.every(source => !source.source_id.includes(location.scene) && source.version))
})

test('validates literals in mock JSON and rejects invented citations, quotes and schema', () => {
  const sources = localAnalysis(scene, rules).rules
  const issue = {
    type: 'continuity', severity: 'medium', reason: 'ผลทดสอบ', quote: 'ชายชราถือไม้เท้า',
    suggestion: 'ตรวจอาวุธ', evidence_refs: ['rule:weapon'], verification: 'supported'
  }
  const response = { summary: 'ผลจำลองบทที่ 4', issues: [issue], open_questions: [] }
  const validate = body => parseAnalysis(body, sources, scene, 1)
  assert.equal(validate(JSON.stringify(response)).issues[0].source, 'ai')
  assert.throws(() => validate('invalid JSON'))
  assert.throws(() => validate(JSON.stringify({ ...response, issues: [{ ...issue, evidence_refs: ['invented'] }] })))
  assert.throws(() => validate(JSON.stringify({ ...response, issues: [{ ...issue, quote: 'invented' }] })))
  assert.throws(() => validate(JSON.stringify({ ...response, issues: [{ ...issue, evidence_refs: [] }] })))
  assert.equal(validate(JSON.stringify({ ...response, issues: [{ ...issue, evidence_refs: [], verification: 'unverified' }] })).issues[0].verification, 'unverified')
})

test('changes the cache key when scene, mode, Canon version or model changes', async () => {
  const input = { text: scene, selection: location, mode: 'balanced', model: 'mock', canonVersion: 'v1' }
  const key = await analysisKey(input)
  assert.equal(key, await analysisKey({ ...input }))
  for (const changes of [{ text: 'edited' }, { selection: { ...location, scene: 'other' } },
    { mode: 'detailed' }, { model: 'other' }, { canonVersion: 'v2' }]) {
    assert.notEqual(key, await analysisKey({ ...input, ...changes }))
  }
})

async function listen (server, context) {
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  context.after(() => new Promise(resolve => server.close(resolve)))
  return `http://127.0.0.1:${server.address().port}`
}

test('uses the dev proxy with a mock upstream and blocks cross-origin requests', async context => {
  const requests = []
  const mock = createServer(async (request, response) => {
    let body = ''
    for await (const chunk of request) body += chunk
    requests.push({ key: request.headers.authorization, body: JSON.parse(body) })
    response.end(JSON.stringify({ choices: [{ message: {
      content: JSON.stringify({ summary: 'ผลจำลองบทที่ 4', issues: [], open_questions: [] })
    } }] }))
  })
  const upstream = await listen(mock, context)
  let middleware
  aiProxy({ url: upstream, key: 'mock-secret', model: 'server-model' }).configureServer({
    config: { base: '/' }, middlewares: { use: handler => { middleware = handler } }
  })
  const proxy = createServer((request, response) => middleware(request, response, () => response.end()))
  const origin = await listen(proxy, context)
  const url = origin + '/api/ai/chat'
  const request = {
    method: 'POST',
    body: JSON.stringify({
      model: 'ignored-client-model',
      messages: [{ role: 'system', content: 'analyst' }, { role: 'user', content: analystPrompt({
        text: scene, selection: location, sources: [], mode: 'balanced', localIssues: []
      }) }],
      response_format: { type: 'json_object' }
    })
  }
  const invoke = from => fetch(url, { ...request, headers: { origin: from, 'content-type': 'application/json' } })
  assert.equal((await invoke('https://other.example')).status, 403)
  assert.equal(requests.length, 0)
  const response = await invoke(origin)
  assert.equal(response.status, 200)
  const data = await response.json()
  assert.equal(parseAnalysis(data.choices[0].message.content, [], scene, 8).summary, 'ผลจำลองบทที่ 4')
  assert.equal(requests.length, 1)
  assert.equal(requests[0].key, 'Bearer mock-secret')
  assert.equal(requests[0].body.model, 'server-model')
  assert.equal(requests[0].body.response_format.type, 'json_object')
  assert.ok(!JSON.stringify(data).includes('mock-secret'))
})

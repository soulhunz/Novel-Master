import { reactive } from 'vue'

// สถานะ dialog แสดงรายละเอียดแบบ global (รองรับการคลิกต่อไปยังรหัสอื่น พร้อมปุ่มย้อนกลับ)
const detail = reactive({ open: false, stack: [] })

export function useDetail () {
  function openId (id) {
    detail.stack.push(id)
    detail.open = true
  }
  function back () {
    detail.stack.pop()
    if (!detail.stack.length) detail.open = false
  }
  function close () {
    detail.open = false
    detail.stack = []
  }
  return { detail, openId, back, close }
}

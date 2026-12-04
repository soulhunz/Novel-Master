// ดึงรายชื่อไฟล์รูปจากโฟลเดอร์ Google Drive (ที่แชร์แบบ Anyone with the link)
// แล้วสร้าง /drive-images.json = { "ISL01-MC": "<fileId>", ... } ให้แอปจับคู่รูปกับรหัสอัตโนมัติ
// - ตอน dev: ดึงสดทุกครั้งที่แอปเรียก (อัปโหลดรูปแล้วกด ⟳ ในแอปได้เลย)
// - ตอน build: ดึงครั้งเดียวแล้วใส่ไฟล์ไว้ใน dist/
const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif|bmp)$/i
const decode = s => s
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))

async function listFolder (folderId, depth = 0) {
  const res = await fetch(`https://drive.google.com/embeddedfolderview?id=${folderId}`)
  if (!res.ok) throw new Error(`Drive folder ${folderId}: HTTP ${res.status}`)
  const html = await res.text()
  const files = []
  // แต่ละไฟล์อยู่ในบล็อก <div class="flip-entry" id="entry-FILEID"> ... <div class="flip-entry-title">NAME</div>
  for (const chunk of html.split(/(?=<div[^>]*class="flip-entry")/).slice(1)) {
    const id = (chunk.match(/id="entry-([\w-]+)"/) || [])[1]
    const title = (chunk.match(/class="flip-entry-title"[^>]*>([^<]*)</) || [])[1]
    if (!id || title == null) continue
    const name = decode(title).trim()
    if (/\/folders\//.test(chunk) && !IMAGE_EXT.test(name)) {
      if (depth < 2) files.push(...await listFolder(id, depth + 1)) // รองรับโฟลเดอร์ย่อย 2 ชั้น
    } else if (IMAGE_EXT.test(name)) {
      files.push({ id, name })
    }
  }
  return files
}

// ชื่อไฟล์ → รหัส: "ISL01-MC.jpg", "isl01-mc เรน.png", "ISL01-MC_v2.webp" → "ISL01-MC"
function idFromName (name) {
  const base = name.replace(IMAGE_EXT, '').trim().toUpperCase()
  const m = base.match(/^[A-Z]{2,4}\d*(?:-[A-Z]{2,4}\d*)*(?:-\d{2,3})?/)
  return m ? m[0] : null
}

export async function buildDriveImageMap (folderIds) {
  const map = {}
  for (const folderId of folderIds) {
    for (const f of await listFolder(folderId)) {
      const id = idFromName(f.name)
      if (id && !map[id]) map[id] = f.id
    }
  }
  return map
}

export default function driveImages (folderIds = []) {
  const ids = folderIds.filter(Boolean)
  const route = '/drive-images.json'
  return {
    name: 'drive-images',
    configureServer (server) {
      server.middlewares.use(route, async (_req, res) => {
        try {
          const map = ids.length ? await buildDriveImageMap(ids) : {}
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(map))
        } catch (e) {
          res.statusCode = 502
          res.end(JSON.stringify({ error: String(e.message || e) }))
        }
      })
    },
    async generateBundle () {
      let map = {}
      try {
        map = ids.length ? await buildDriveImageMap(ids) : {}
        this.info?.(`drive-images: ${Object.keys(map).length} รูป`)
      } catch (e) {
        this.warn(`drive-images: ดึงรายชื่อรูปจาก Drive ไม่ได้ (${e.message})`)
      }
      this.emitFile({ type: 'asset', fileName: 'drive-images.json', source: JSON.stringify(map) })
    }
  }
}

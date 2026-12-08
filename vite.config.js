import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { quasar, transformAssetUrls } from '@quasar/vite-plugin'
import { fileURLToPath, URL } from 'node:url'
import driveImages from './vite-plugins/driveImages.js'
import aiProxy from './vite-plugins/aiProxy.js'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const localAI = command === 'serve' && env.AI_UPSTREAM_URL && env.AI_MODEL
  return {
    // GitHub Pages เสิร์ฟที่ /<ชื่อ repo>/ (ตั้งโดย workflow)
    base: env.BASE_PATH || '/',
    define: { __AI_LOCAL_MODEL__: JSON.stringify(localAI ? env.AI_MODEL : '') },
    plugins: [
      vue({ template: { transformAssetUrls } }),
      quasar({ sassVariables: fileURLToPath(new URL('./src/css/quasar-variables.sass', import.meta.url)) }),
      ...(localAI ? [aiProxy({ url: env.AI_UPSTREAM_URL, key: env.AI_API_KEY, model: env.AI_MODEL })] : []),
      // โฟลเดอร์รูปใน Google Drive (คั่นหลายโฟลเดอร์ด้วย ,)
      driveImages((env.DRIVE_IMAGE_FOLDERS || '').split(',').map(s => s.trim()))
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
    }
  }
})

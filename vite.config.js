import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { quasar, transformAssetUrls } from '@quasar/vite-plugin'
import { fileURLToPath, URL } from 'node:url'
import driveImages from './vite-plugins/driveImages.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    // GitHub Pages เสิร์ฟที่ /<ชื่อ repo>/ (ตั้งโดย workflow)
    base: env.BASE_PATH || '/',
    plugins: [
      vue({ template: { transformAssetUrls } }),
      quasar({ sassVariables: fileURLToPath(new URL('./src/css/quasar-variables.sass', import.meta.url)) }),
      // โฟลเดอร์รูปใน Google Drive (คั่นหลายโฟลเดอร์ด้วย ,)
      driveImages((env.DRIVE_IMAGE_FOLDERS || '').split(',').map(s => s.trim()))
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
    }
  }
})

import { createApp } from 'vue'
import { Quasar, Dark, Notify, Loading, LocalStorage, Dialog } from 'quasar'
import '@quasar/extras/material-icons/material-icons.css'
import '@quasar/extras/material-icons-outlined/material-icons-outlined.css'
import 'quasar/src/css/index.sass'
import './css/app.scss'

import App from './App.vue'
import router from './router'

createApp(App)
  .use(Quasar, {
    plugins: { Dark, Notify, Loading, LocalStorage, Dialog },
    config: { dark: true }
  })
  .use(router)
  .mount('#app')

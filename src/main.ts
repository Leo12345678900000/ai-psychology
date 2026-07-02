import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { pinia } from './stores'
import 'vant/lib/index.css'
import 'element-plus/dist/index.css'
import './styles/global.less'
import './styles/admin.less'

const app = createApp(App)
app.use(pinia)
app.use(router)
app.mount('#app')

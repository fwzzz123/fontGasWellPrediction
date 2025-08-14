import './assets/main.scss'
import { persist } from '@/util/persistence'
import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'  // 导入Element Plus CSS
import router from './router'   // 导入路由
import App from './App.vue'
import store from './store'
import { createPinia } from 'pinia'

const initPersistedData = () => {
    // 恢复滚动位置
    const scrollPositions = persist.get('scrollPositions') || {}
    window.addEventListener('beforeunload', () => {
        scrollPositions[window.location.pathname] = {
            x: window.scrollX,
            y: window.scrollY
        }
        persist.set('scrollPositions', scrollPositions)
    })
}

const app = createApp(App)
initPersistedData()
app.use(createPinia())
app.use(store)
app.use(router)  // 使用路由
app.use(ElementPlus)
app.mount('#app')

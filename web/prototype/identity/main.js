import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import '../../src/style/starter-application.scss'
import './prototype.css'
import App from './App.vue'
createApp(App).use(ElementPlus).mount('#app')

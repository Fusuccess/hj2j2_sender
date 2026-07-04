import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import App from './App.vue'
import './styles/theme.css'
import { useTheme } from './composables/useTheme.js'

const { initTheme } = useTheme()
initTheme()

createApp(App).use(ElementPlus, { locale: zhCn }).mount('#app')

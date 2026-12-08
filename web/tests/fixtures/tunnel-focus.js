// Actual editor and styles, synthetic fields only; no API, login or credentials.
import { createApp, h } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import '../../src/style/starter-application.scss'
import '../../src/view/starter/tunnel/tunnel.css'
import RecordEditor from '../../src/view/starter/tunnel/RecordEditor.vue'
const app = createApp({ setup: () => () => h('section', { class: 'starter-application tunnel-page' }, [
  h('button', { id: 'away', type: 'button' }, '离开输入框'),
  h(RecordEditor, { kind: 'sites', available: true, busy: false, row: { title: '合成站点', enabled: true } })
]) })
app.use(ElementPlus); app.mount('#fixture')
const input = () => document.querySelector('.tunnel-editor .el-input__inner')
const wrapper = () => input().closest('.el-input__wrapper')
let points = [], captured
const snapshot = phase => {
  const field = input(), outer = getComputedStyle(wrapper()), inner = getComputedStyle(field)
  const animations = wrapper().getAnimations()
  if (animations.length > 8) throw Error('finite component animation limit exceeded')
  return { phase, forcedColorsActive: matchMedia('(forced-colors: active)').matches, active: field === document.activeElement, focusVisible: field.matches(':focus-visible'), wrapperShadow: outer.boxShadow, wrapperOutlineStyle: outer.outlineStyle, wrapperOutlineWidth: outer.outlineWidth, wrapperOutlineColor: outer.outlineColor, innerOutlineStyle: inner.outlineStyle, innerOutlineWidth: inner.outlineWidth, minHeight: wrapper().getBoundingClientRect().height, transitionProperty: outer.transitionProperty, transitionDuration: outer.transitionDuration, inputBorder: outer.getPropertyValue('--el-input-border-color').trim(), animations: animations.map(animation => ({ property: animation.transitionProperty || 'other', state: animation.playState, duration: animation.effect.getTiming().duration })) }
}
async function finishAnimations() {
  let timer
  try {
    await Promise.race([Promise.all(wrapper().getAnimations().map(animation => animation.finished.catch(() => {}))), new Promise((_, reject) => { timer = setTimeout(() => reject(Error('bounded component animation did not finish')), 1000) })])
  } finally { clearTimeout(timer) }
}
window.tunnelFocusFixture = {
  disableShadowTransition() {
    const property = getComputedStyle(wrapper()).transitionProperty
    if (property !== 'box-shadow' && property !== 'none') throw Error('shadow control would alter unobserved transition properties')
    wrapper().style.transitionProperty = 'none'
    return { before: property, after: getComputedStyle(wrapper()).transitionProperty }
  },
  async arm() {
    await finishAnimations()
    const baseline = snapshot('settled-unfocused')
    points = []
    captured = new Promise(resolve => {
      input().addEventListener('focus', () => {
        points.push(snapshot('focus-event'))
        requestAnimationFrame(() => { points.push(snapshot('raf-1')); requestAnimationFrame(() => { points.push(snapshot('raf-2')); resolve() }) })
      }, { once: true })
    })
    return baseline
  },
  async result() {
    await captured
    // Terminal sampling classifies transient versus persistent behavior. The
    // earlier focus/RAF points remain mandatory assertions, never discarded.
    await finishAnimations(); points.push(snapshot('settled-focused'))
    return points
  }
}

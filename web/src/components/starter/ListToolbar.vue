<script>
import { h } from 'vue'
export default {
  props: { label: { type: String, required: true } },
  setup(props, { slots }) {
    // A native element vnode avoids collision with the globally registered Search icon.
    return () => h('search', { class: 'starter-list-toolbar', 'aria-label': props.label }, slots.default?.())
  }
}
</script>
<style scoped>
.starter-list-toolbar { display: block; margin-block: 1rem; }
</style>

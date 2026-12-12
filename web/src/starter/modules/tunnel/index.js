import { defineModule } from '../registry'

export default defineModule({
  id: 'tunnel',
  pages: [
    { name: 'StarterTunnel', path: 'tunnel', title: '边缘隧道', icon: 'Box', order: 70, entry: 'dataReadable', component: () => import('@/view/starter/tunnel/index.vue') },
    { name: 'StarterTunnelSite', path: 'tunnel/sites/:id', title: '站点详情', icon: 'Box', order: 71, hidden: true, navOwner: 'StarterTunnel', entry: 'dataReadable', component: () => import('@/view/starter/tunnel/site.vue') }
  ]
})

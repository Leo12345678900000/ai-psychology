import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import { pinia } from '@/stores'
import { useAdminStore } from '@/stores/admin'
import { useUserStore } from '@/stores/user'

const UserLayout = () => import('@/layouts/UserLayout.vue')
const AdminLayout = () => import('@/layouts/AdminLayout.vue')

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/user/welcome' },
  {
    path: '/user/welcome',
    name: 'user-welcome',
    component: () => import('@/views/user/Welcome.vue'),
    meta: { title: '欢迎', side: 'user' }
  },
  {
    path: '/user/login',
    name: 'user-login',
    component: () => import('@/views/user/Login.vue'),
    meta: { title: '登录', side: 'user', guest: true }
  },
  {
    path: '/user',
    component: UserLayout,
    meta: { side: 'user', auth: true },
    children: [
      {
        path: 'home',
        name: 'user-home',
        component: () => import('@/views/user/Home.vue'),
        meta: { title: '首页', tab: 'home' }
      },
      {
        path: 'chat',
        name: 'user-chat',
        component: () => import('@/views/user/Chat.vue'),
        meta: { title: 'AI 对话', tab: 'chat', fullScreen: true }
      },
      {
        path: 'sessions',
        name: 'user-sessions',
        component: () => import('@/views/user/Sessions.vue'),
        meta: { title: '会话记录' }
      },
      {
        path: 'emotion',
        name: 'user-emotion',
        component: () => import('@/views/user/Emotion.vue'),
        meta: { title: '我的情绪', tab: 'emotion' }
      },
      {
        path: 'diary',
        name: 'user-diary',
        component: () => import('@/views/user/Diary.vue'),
        meta: { title: '情绪日记' }
      },
      {
        path: 'exercises',
        name: 'user-exercises',
        component: () => import('@/views/user/Exercises.vue'),
        meta: { title: '心理练习' }
      },
      {
        path: 'profile',
        name: 'user-profile',
        component: () => import('@/views/user/Profile.vue'),
        meta: { title: '个人中心', tab: 'profile' }
      }
    ]
  },
  {
    path: '/admin/login',
    name: 'admin-login',
    component: () => import('@/views/admin/Login.vue'),
    meta: { title: '管理登录', side: 'admin', guest: true }
  },
  {
    path: '/admin',
    component: AdminLayout,
    meta: { side: 'admin', adminAuth: true },
    redirect: '/admin/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'admin-dashboard',
        component: () => import('@/views/admin/Dashboard.vue'),
        meta: { title: '数据概览' }
      },
      {
        path: 'sessions',
        name: 'admin-sessions',
        component: () => import('@/views/admin/Sessions.vue'),
        meta: { title: '会话管理' }
      },
      {
        path: 'rag',
        name: 'admin-rag',
        component: () => import('@/views/admin/Rag.vue'),
        meta: { title: '知识库管理' }
      },
      {
        path: 'crisis',
        name: 'admin-crisis',
        component: () => import('@/views/admin/Crisis.vue'),
        meta: { title: '危机预警' }
      },
      {
        path: 'users',
        name: 'admin-users',
        component: () => import('@/views/admin/Users.vue'),
        meta: { title: '用户管理' }
      },
      {
        path: 'quality',
        name: 'admin-quality',
        component: () => import('@/views/admin/Quality.vue'),
        meta: { title: 'AI 质检' }
      },
      {
        path: 'system',
        name: 'admin-system',
        component: () => import('@/views/admin/System.vue'),
        meta: { title: '系统监控' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

router.afterEach(to => {
  document.body.classList.toggle('admin-mode', to.path.startsWith('/admin'))
  document.body.classList.toggle('user-mode', to.path.startsWith('/user'))
  document.documentElement.classList.toggle('admin-mode', to.path.startsWith('/admin'))
})

router.beforeEach(async (to, _from, next) => {
  const title = to.meta.title as string | undefined
  document.title = title ? `${title} - 心语 AI 心理助手` : '心语 AI 心理助手'

  const userStore = useUserStore(pinia)
  const adminStore = useAdminStore(pinia)
  await userStore.init()

  if (to.meta.adminAuth && !adminStore.isLoggedIn()) {
    next({ path: '/admin/login', query: { redirect: to.fullPath } })
    return
  }

  if (to.meta.auth && !userStore.isLoggedIn) {
    next({ path: '/user/login', query: { redirect: to.fullPath } })
    return
  }

  if (to.meta.guest && to.meta.side === 'user' && userStore.isLoggedIn && to.path === '/user/login') {
    next('/user/home')
    return
  }

  if (to.meta.guest && to.meta.side === 'admin' && adminStore.isLoggedIn() && to.path === '/admin/login') {
    next('/admin/dashboard')
    return
  }

  next()
})

export default router

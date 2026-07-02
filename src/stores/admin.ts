import { defineStore } from 'pinia'
import { ref } from 'vue'
import { adminSessionRepository } from '@/db/repositories/localRepository'

const ADMIN_USER = { username: 'admin', password: 'admin123', nickname: '管理员' }

export const useAdminStore = defineStore('admin', () => {
  const token = ref<string | null>(adminSessionRepository.getToken())
  const adminInfo = ref<{ username: string; nickname: string } | null>(
    token.value ? { username: ADMIN_USER.username, nickname: ADMIN_USER.nickname } : null
  )

  function login(username: string, password: string): { ok: boolean; message?: string } {
    if (username === ADMIN_USER.username && password === ADMIN_USER.password) {
      const t = `admin_${Date.now()}`
      token.value = t
      adminInfo.value = { username: ADMIN_USER.username, nickname: ADMIN_USER.nickname }
      adminSessionRepository.setToken(t)
      return { ok: true }
    }
    return { ok: false, message: '管理员账号或密码错误' }
  }

  function logout(): void {
    token.value = null
    adminInfo.value = null
    adminSessionRepository.setToken(null)
  }

  const isLoggedIn = () => !!token.value

  return { token, adminInfo, login, logout, isLoggedIn }
})

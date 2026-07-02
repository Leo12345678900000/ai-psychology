import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { UserAccount } from '@/types'
import { genId, getItem, setItem } from '@/utils/storage'
import { userRepository } from '@/db/repositories/localRepository'

export const useUserStore = defineStore('user', () => {
  const currentUser = ref<UserAccount | null>(null)
  const users = ref<UserAccount[]>([])
  const disclaimerAccepted = ref(getItem<boolean>('disclaimer_accepted', false))

  const isLoggedIn = computed(() => !!currentUser.value)

  async function init(): Promise<void> {
    currentUser.value = await userRepository.getCurrentUser()
    users.value = await userRepository.getAllUsers()
  }

  async function register(username: string, password: string, nickname: string): Promise<{ ok: boolean; message?: string }> {
    try {
      const user = await userRepository.register(username, password, nickname, genId(), new Date().toISOString())
      currentUser.value = user
      users.value = await userRepository.getAllUsers()
      return { ok: true }
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : '注册失败' }
    }
  }

  async function login(username: string, password: string): Promise<{ ok: boolean; message?: string }> {
    try {
      currentUser.value = await userRepository.login(username, password)
      users.value = await userRepository.getAllUsers()
      return { ok: true }
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : '用户名或密码错误' }
    }
  }

  function logout(): void {
    currentUser.value = null
    userRepository.logout()
  }

  function acceptDisclaimer(): void {
    disclaimerAccepted.value = true
    setItem('disclaimer_accepted', true)
  }

  async function refreshUsers(): Promise<void> {
    users.value = await userRepository.getAllUsers()
  }

  function getAllUsers(): UserAccount[] {
    return users.value
  }

  void init()

  return {
    currentUser,
    users,
    disclaimerAccepted,
    isLoggedIn,
    init,
    register,
    login,
    logout,
    acceptDisclaimer,
    refreshUsers,
    getAllUsers
  }
})

import type { CrisisRecord, EmotionDiary, UserAccount } from '@/types'
import { getItem, setItem } from '@/utils/storage'
import { createSalt, sha256 } from '../crypto'
import { db, type LocalCrisisRecord, type LocalEmotionDiary, type LocalUserAccount } from '../index'

const MIGRATED_KEY = 'indexeddb_migrated_v1'
const CURRENT_USER_SESSION_KEY = 'xinyu_current_user_id'
const ADMIN_TOKEN_SESSION_KEY = 'xinyu_admin_token'

async function passwordHash(password: string, salt: string): Promise<string> {
  return sha256(`${salt}:${password}`)
}

export const userRepository = {
  async migrateLegacy(): Promise<void> {
    const migrated = getItem<boolean>(MIGRATED_KEY, false)
    const legacyUsers = getItem<UserAccount[]>('users', [])
    const current = getItem<UserAccount | null>('current_user', null)
    const hasLocalUsers = (await db.users.count()) > 0
    if (migrated && hasLocalUsers) return

    const candidates = [...legacyUsers]
    if (current?.id && !candidates.some(user => user.id === current.id)) {
      candidates.push(current)
    }

    for (const legacy of candidates) {
      const existing = await db.users.get(legacy.id)
      if (existing) continue
      const salt = createSalt()
      await db.users.put({
        ...legacy,
        salt,
        password: await passwordHash(legacy.password || '', salt)
      })
    }

    if (current?.id) sessionStorage.setItem(CURRENT_USER_SESSION_KEY, current.id)
    setItem(MIGRATED_KEY, true)
  },

  async getCurrentUser(): Promise<UserAccount | null> {
    await this.migrateLegacy()
    const id = sessionStorage.getItem(CURRENT_USER_SESSION_KEY)
    if (!id) return null
    return (await db.users.get(id)) || null
  },

  async getAllUsers(): Promise<UserAccount[]> {
    await this.migrateLegacy()
    return db.users.toArray()
  },

  async register(username: string, password: string, nickname: string, id: string, createdAt: string): Promise<UserAccount> {
    await this.migrateLegacy()
    const existing = await db.users.where('username').equals(username).first()
    if (existing) throw new Error('用户名已存在')
    const salt = createSalt()
    const user: LocalUserAccount = {
      id,
      username,
      nickname,
      password: await passwordHash(password, salt),
      salt,
      createdAt
    }
    await db.users.put(user)
    sessionStorage.setItem(CURRENT_USER_SESSION_KEY, id)
    return user
  },

  async login(username: string, password: string): Promise<UserAccount> {
    await this.migrateLegacy()
    const user = await db.users.where('username').equals(username).first()
    if (!user) throw new Error('用户名或密码错误')
    const salt = user.salt || ''
    const expected = salt ? await passwordHash(password, salt) : password
    if (user.password !== expected) throw new Error('用户名或密码错误')
    sessionStorage.setItem(CURRENT_USER_SESSION_KEY, user.id)
    return user
  },

  logout(): void {
    sessionStorage.removeItem(CURRENT_USER_SESSION_KEY)
  }
}

export const crisisRepository = {
  async migrateLegacy(): Promise<void> {
    await userRepository.migrateLegacy()
    const legacy = getItem<CrisisRecord[]>('crisis_records', [])
    for (const record of legacy) {
      const existing = await db.crisisRecords.get(record.id)
      if (!existing) await db.crisisRecords.put({ ...record, syncStatus: 'local_only' })
    }
  },

  async list(): Promise<LocalCrisisRecord[]> {
    await this.migrateLegacy()
    return db.crisisRecords.orderBy('time').reverse().toArray()
  },

  async add(record: CrisisRecord): Promise<void> {
    await db.crisisRecords.put({ ...record, syncStatus: 'local_only' })
  },

  async update(id: string, patch: Partial<LocalCrisisRecord>): Promise<void> {
    await db.crisisRecords.update(id, patch)
  }
}

export const diaryRepository = {
  async migrateLegacy(): Promise<void> {
    await userRepository.migrateLegacy()
    const legacy = getItem<EmotionDiary[]>('emotion_diaries', [])
    for (const diary of legacy) {
      const existing = await db.emotionDiaries.get(diary.id)
      if (!existing) {
        await db.emotionDiaries.put({
          ...diary,
          updatedAt: diary.createdAt,
          syncStatus: 'local_only'
        })
      }
    }
  },

  async list(): Promise<LocalEmotionDiary[]> {
    await this.migrateLegacy()
    return db.emotionDiaries.orderBy('createdAt').reverse().toArray()
  },

  async add(diary: EmotionDiary): Promise<void> {
    await db.emotionDiaries.put({
      ...diary,
      updatedAt: diary.createdAt,
      syncStatus: 'local_only'
    })
  }
}

export const adminSessionRepository = {
  getToken(): string | null {
    return sessionStorage.getItem(ADMIN_TOKEN_SESSION_KEY)
  },

  setToken(token: string | null): void {
    if (token) sessionStorage.setItem(ADMIN_TOKEN_SESSION_KEY, token)
    else sessionStorage.removeItem(ADMIN_TOKEN_SESSION_KEY)
  }
}

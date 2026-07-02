import Dexie, { type Table } from 'dexie'
import type { CrisisRecord, EmotionDiary, UserAccount } from '@/types'

export type SyncStatus = 'local_only' | 'pending' | 'synced'

export interface LocalUserAccount extends UserAccount {
  salt?: string
}

export interface LocalCrisisRecord extends CrisisRecord {
  syncStatus?: SyncStatus
}

export interface LocalEmotionDiary extends EmotionDiary {
  updatedAt?: string
  deletedAt?: string
  syncStatus?: SyncStatus
}

export interface LocalSetting {
  key: string
  value: unknown
}

class XinyuLocalDb extends Dexie {
  users!: Table<LocalUserAccount, string>
  crisisRecords!: Table<LocalCrisisRecord, string>
  emotionDiaries!: Table<LocalEmotionDiary, string>
  settings!: Table<LocalSetting, string>

  constructor() {
    super('xinyu_local_data')
    this.version(1).stores({
      users: 'id, username, createdAt',
      crisisRecords: 'id, userId, sessionId, level, status, time, syncStatus',
      emotionDiaries: 'id, userId, date, createdAt, syncStatus',
      settings: 'key'
    })
  }
}

export const db = new XinyuLocalDb()

import { describe, expect, it } from 'vitest'
import { sha256, createSalt } from '@/db/crypto'

describe('crypto utils', () => {
  it('sha256 returns stable hash for same input', async () => {
    const a = await sha256('test-password')
    const b = await sha256('test-password')
    expect(a).toBe(b)
    expect(a.length).toBeGreaterThan(0)
  })

  it('createSalt returns unique values', () => {
    expect(createSalt()).not.toBe(createSalt())
  })
})

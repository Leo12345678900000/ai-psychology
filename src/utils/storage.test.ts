import { describe, expect, it } from 'vitest'
import { getItem, genId, truncate } from '@/utils/storage'

describe('storage utils', () => {
  it('getItem returns fallback when key missing', () => {
    expect(getItem('__missing_key__', 'default')).toBe('default')
  })

  it('genId generates non-empty unique-ish ids', () => {
    const a = genId()
    const b = genId()
    expect(a).toBeTruthy()
    expect(b).toBeTruthy()
    expect(a).not.toBe(b)
  })

  it('truncate shortens long text', () => {
    expect(truncate('hello world', 5)).toBe('hello...')
    expect(truncate('short', 10)).toBe('short')
  })
})

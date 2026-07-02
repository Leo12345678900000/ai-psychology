import { describe, expect, it } from 'vitest'
import { renderMarkdown } from '@/utils/markdown'

describe('renderMarkdown', () => {
  it('renders bold markdown', () => {
    const html = renderMarkdown('**bold**')
    expect(html).toContain('<strong>bold</strong>')
  })

  it('sanitizes script tags', () => {
    const html = renderMarkdown('<script>alert(1)</script>')
    expect(html.toLowerCase()).not.toContain('<script')
  })
})

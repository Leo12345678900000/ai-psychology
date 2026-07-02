import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'

const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true
})

export function renderMarkdown(content: string): string {
  const html = md.render(content || '')
  return DOMPurify.sanitize(html)
}

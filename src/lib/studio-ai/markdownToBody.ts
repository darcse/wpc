import {markdownToPortableText} from '@portabletext/markdown'

import {newKey} from './keys'
import type {PortableTextBlock} from './types'

const ALLOWED_STYLES = new Set(['normal', 'h2', 'h3', 'blockquote'])

/**
 * Map disallowed Markdown constructs into blockContent-safe Markdown,
 * then convert with @portabletext/markdown. Drop image/table/code objects.
 */
export function markdownToBodyBlocks(markdown: string): PortableTextBlock[] {
  const prepared = preprocessMarkdown(markdown)
  const raw = markdownToPortableText(prepared) as Array<Record<string, unknown>>

  const blocks: PortableTextBlock[] = []
  for (const item of raw) {
    if (item._type !== 'block') continue

    let style =
      typeof item.style === 'string' ? item.style : 'normal'
    if (style === 'h1' || style === 'h4' || style === 'h5' || style === 'h6') {
      style = style === 'h1' ? 'h2' : 'h3'
    }
    if (!ALLOWED_STYLES.has(style)) {
      style = 'normal'
    }

    const children = Array.isArray(item.children)
      ? (item.children as Array<Record<string, unknown>>)
          .filter((c) => c._type === 'span' && typeof c.text === 'string')
          .map((c) => ({
            _type: 'span' as const,
            _key: typeof c._key === 'string' ? c._key : newKey(),
            text: String(c.text),
            marks: Array.isArray(c.marks)
              ? (c.marks as unknown[]).filter(
                  (m): m is string =>
                    typeof m === 'string' && (m === 'strong' || m === 'em' || m.length > 0),
                )
              : [],
          }))
      : [{_type: 'span' as const, _key: newKey(), text: '', marks: []}]

    const markDefs = Array.isArray(item.markDefs)
      ? (item.markDefs as Array<Record<string, unknown>>)
          .filter((d) => d._type === 'link' && typeof d.href === 'string')
          .map((d) => ({
            _type: 'link',
            _key: typeof d._key === 'string' ? d._key : newKey(),
            href: String(d.href),
          }))
      : []

    const block: PortableTextBlock = {
      _type: 'block',
      _key: typeof item._key === 'string' ? item._key : newKey(),
      style,
      children,
      markDefs,
    }

    if (typeof item.listItem === 'string') {
      block.listItem = item.listItem === 'number' ? 'number' : 'bullet'
    }
    if (typeof item.level === 'number') {
      block.level = item.level
    }

    blocks.push(block)
  }

  return blocks
}

function preprocessMarkdown(input: string): string {
  let md = input.replace(/\r\n/g, '\n')
  // h1 → h2
  md = md.replace(/^#\s+/gm, '## ')
  // strip fenced code blocks
  md = md.replace(/```[\s\S]*?```/g, '\n')
  // strip images
  md = md.replace(/!\[[^\]]*]\([^)]*\)/g, '')
  // crude table row drop
  md = md
    .split('\n')
    .filter((line) => !/^\s*\|.*\|\s*$/.test(line))
    .join('\n')
  return md.trim()
}

export function collectBodyStyles(blocks: PortableTextBlock[]): string[] {
  const styles = new Set<string>()
  for (const b of blocks) {
    if (b.style) styles.add(b.style)
    if (b.listItem) styles.add(`list:${b.listItem}`)
  }
  return [...styles].sort()
}

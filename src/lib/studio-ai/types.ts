export type SourceDraft = {
  _type: 'sourceItem'
  _key: string
  title: string
  url?: string
}

export type PortableTextSpan = {
  _type: 'span'
  _key: string
  text: string
  marks?: string[]
}

export type PortableTextMarkDef = {
  _key: string
  _type: string
  href?: string
  [key: string]: unknown
}

export type PortableTextBlock = {
  _type: 'block'
  _key: string
  style?: string
  listItem?: string
  level?: number
  children: PortableTextSpan[]
  markDefs?: PortableTextMarkDef[]
}

export type GenreDraftResult = {
  summary: string
  body: PortableTextBlock[]
  sources: SourceDraft[]
  warnings: string[]
  meta: {
    model: string
    geminiCalls: number
    bodyStyles: string[]
  }
}

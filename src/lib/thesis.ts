import fs from 'fs'
import path from 'path'

export interface ThesisParagraphSegment {
  type: 'text' | 'footnote'
  value: string
  noteNumber?: number
}

export interface ThesisSubsection {
  title?: string
  paragraphs: {
    raw: string
    isBlockQuote?: boolean
    segments: ThesisParagraphSegment[]
  }[]
}

export interface ThesisChapter {
  id: string
  numeral: string
  title: string
  readingMinutes: number
  wordCount: number
  epigraph?: string
  subsections: ThesisSubsection[]
}

export interface ParsedThesis {
  title: string
  subtitle: string
  author: string
  course: string
  program: string
  university: string
  date: string
  supervisors: { name: string; department: string; role: string }[]
  totalWords: number
  chapters: ThesisChapter[]
  bibliography: {
    primary: string[]
    secondary: string[]
  }
  footnotes: Record<number, string>
}

function tokenizeFootnotes(
  text: string,
  validNotes: Set<number>,
  lastSeenRef: { current: number }
): ThesisParagraphSegment[] {
  // Match footnote numbers embedded after words/punctuation in the exported .txt
  // e.g., `Herbert1`, `planets; 2`, `Erewhon,37`, `CHOAM51,`, `January 15th, 2025.142`
  const regex = /([A-Za-z\u2019\u201d"'.;,)\]])(\s?)(\d{1,3})(?=(?:\s|[.,;:!?\u201d"')\]—-]|$))/g
  const segments: ThesisParagraphSegment[] = []
  let lastIndex = 0

  let match: RegExpExecArray | null
  while ((match = regex.exec(text)) !== null) {
    const prefixChar = match[1]
    const space = match[2]
    const numStr = match[3]
    const num = Number(numStr)

    // Disambiguate real sequential footnotes from literal numbers like "15th, 2025" or "467"
    const delta = num - lastSeenRef.current
    const isPlausibleFootnote =
      validNotes.has(num) && delta >= 0 && delta <= 6 && !(prefixChar === ',' && space === ' ' && num > 1900)

    if (!isPlausibleFootnote) {
      continue
    }

    const tokenStart = match.index + prefixChar.length + space.length
    if (tokenStart > lastIndex) {
      segments.push({
        type: 'text',
        value: text.slice(lastIndex, tokenStart),
      })
    }
    segments.push({
      type: 'footnote',
      value: numStr,
      noteNumber: num,
    })
    lastSeenRef.current = num
    lastIndex = tokenStart + numStr.length
  }

  if (lastIndex < text.length) {
    segments.push({
      type: 'text',
      value: text.slice(lastIndex),
    })
  }

  return segments.length > 0 ? segments : [{ type: 'text', value: text }]
}

let cachedThesis: ParsedThesis | null = null

export function getParsedThesis(): ParsedThesis {
  if (cachedThesis) return cachedThesis

  const txtPath = path.join(process.cwd(), 'public', 'Final Draft.txt')
  const rawContent = fs.readFileSync(txtPath, 'utf-8')
  const rawLines = rawContent.split(/\r?\n/)

  // 1. Parse footnotes first (lines starting with `1 Frank Herbert...` after Bibliography)
  const bibIndex = rawLines.findIndex((l) => l.trim() === 'Bibliography')
  const firstFootnoteIdx = rawLines.findIndex(
    (l, idx) => idx > bibIndex && /^1\s+Frank Herbert/.test(l.trim())
  )

  const footnotes: Record<number, string> = {}
  if (firstFootnoteIdx !== -1) {
    for (let i = firstFootnoteIdx; i < rawLines.length; i++) {
      const line = rawLines[i].trim()
      if (!line || line.startsWith('---') || line === 'Deman 2') continue
      const m = line.match(/^(\d{1,3})\s+(.*)$/)
      if (m) {
        const n = Number(m[1])
        if (n >= 1 && n <= 150) {
          footnotes[n] = m[2].trim()
        }
      }
    }
  }
  const validNotes = new Set(Object.keys(footnotes).map(Number))

  // 2. Parse Bibliography (Primary & Secondary Sources)
  const primary: string[] = []
  const secondary: string[] = []
  if (bibIndex !== -1 && firstFootnoteIdx !== -1) {
    let mode: 'none' | 'primary' | 'secondary' = 'none'
    for (let i = bibIndex + 1; i < firstFootnoteIdx; i++) {
      const line = rawLines[i].trim()
      if (!line) continue
      if (line === 'Primary Sources') {
        mode = 'primary'
        continue
      }
      if (line === 'Secondary Sources') {
        mode = 'secondary'
        continue
      }
      if (mode === 'primary') primary.push(line)
      else if (mode === 'secondary') secondary.push(line)
    }
  }

  // 3. Parse Chapters & Subsections between Acknowledgements and Bibliography
  const ackIdx = rawLines.findIndex((l) => l.trim().startsWith('Acknowledgements'))
  const tocIdx = rawLines.findIndex((l) => l.trim() === 'Table of Contents')
  const tocEndIdx = rawLines.findIndex(
    (l, idx) => idx > tocIdx && l.trim().startsWith('VI. Bibliography')
  )
  const introIdx = rawLines.findIndex(
    (l, idx) => idx > (tocEndIdx !== -1 ? tocEndIdx : tocIdx) && l.trim() === 'I. Introduction'
  )

  const lastSeenRef = { current: 0 }

  const makeParagraph = (rawLine: string) => {
    const trimmed = rawLine.trim()
    const isQuote =
      (trimmed.startsWith('“') || trimmed.startsWith('"')) &&
      (trimmed.includes('”—') || trimmed.length < 240)
    return {
      raw: trimmed,
      isBlockQuote: isQuote,
      segments: tokenizeFootnotes(trimmed, validNotes, lastSeenRef),
    }
  }

  const chapters: ThesisChapter[] = []

  // Chapter 0: Acknowledgements
  if (ackIdx !== -1 && tocIdx !== -1) {
    const ackParas = rawLines
      .slice(ackIdx + 1, tocIdx)
      .map((l) => l.trim())
      .filter(Boolean)
      .map(makeParagraph)
    const words = ackParas.reduce((acc, p) => acc + p.raw.split(/\s+/).length, 0)
    chapters.push({
      id: 'acknowledgements',
      numeral: '00',
      title: 'Acknowledgements',
      wordCount: words,
      readingMinutes: Math.max(1, Math.round(words / 220)),
      subsections: [{ paragraphs: ackParas }],
    })
  }

  // Major body chapters definitions matching Final Draft.txt lines
  const chapterMarkers: {
    match: (t: string, lineIdx: number) => boolean
    id: string
    numeral: string
    title: string
  }[] = [
    {
      match: (t) => t === 'I. Introduction',
      id: 'introduction',
      numeral: 'I',
      title: 'Introduction',
    },
    {
      match: (t) => t.startsWith('II. Constructing the Dialectic'),
      id: 'dialectic-neo-feudalism',
      numeral: 'II',
      title: 'Constructing the Dialectic in a Technologically Backward Universe',
    },
    {
      match: (t) => t === 'III. The Fremen',
      id: 'the-fremen',
      numeral: 'III',
      title: 'The Fremen & Ecology of Arrakis',
    },
    {
      match: (t) => t === 'IV. Corruption of the Fremen',
      id: 'corruption-of-the-fremen',
      numeral: 'IV',
      title: 'Corruption of the Fremen',
    },
    {
      match: (t) => t === 'IV. Conclusion' || t === 'V. Conclusion',
      id: 'conclusion',
      numeral: 'V',
      title: 'Conclusion',
    },
  ]

  const subsectionTitles: Record<string, string> = {
    'Neo-Feudalism': 'a. Neo-Feudalism & CHOAM',
    'The Spacing Guild': 'b. The Spacing Guild',
    'Fremen Society': 'a. Fremen Society & Water Discipline',
    'The Sandworm': 'b. The Sandworm (Shai-hulud) & The Crysknife',
    'Corruption by Liet': 'a. Ecological Manipulation by Pardot & Liet Kynes',
    'The Corruption by the Bene Gesserit and Paul the Messiah':
      'b. The Bene Gesserit & Paul the False Messiah',
  }

  if (introIdx !== -1 && bibIndex !== -1) {
    let currentChapter: ThesisChapter | null = null
    let currentSub: ThesisSubsection = { paragraphs: [] }

    for (let i = introIdx; i < bibIndex; i++) {
      const trimmed = rawLines[i].trim()
      if (!trimmed) continue

      const matchedChap = chapterMarkers.find((cm) => cm.match(trimmed, i))
      if (matchedChap) {
        if (currentChapter) {
          if (currentSub.paragraphs.length > 0) {
            currentChapter.subsections.push(currentSub)
          }
          const wc = currentChapter.subsections.reduce(
            (sum, s) =>
              sum + s.paragraphs.reduce((ps, p) => ps + p.raw.split(/\s+/).length, 0),
            0
          )
          currentChapter.wordCount = wc
          currentChapter.readingMinutes = Math.max(1, Math.round(wc / 225))
          chapters.push(currentChapter)
        }
        currentChapter = {
          id: matchedChap.id,
          numeral: matchedChap.numeral,
          title: matchedChap.title,
          wordCount: 0,
          readingMinutes: 1,
          subsections: [],
        }
        currentSub = { paragraphs: [] }
        continue
      }

      if (subsectionTitles[trimmed] && currentChapter) {
        if (currentSub.paragraphs.length > 0) {
          currentChapter.subsections.push(currentSub)
        }
        currentSub = {
          title: subsectionTitles[trimmed],
          paragraphs: [],
        }
        continue
      }

      if (currentChapter) {
        currentSub.paragraphs.push(makeParagraph(trimmed))
      }
    }

    if (currentChapter) {
      if (currentSub.paragraphs.length > 0) {
        currentChapter.subsections.push(currentSub)
      }
      const wc = currentChapter.subsections.reduce(
        (sum, s) =>
          sum + s.paragraphs.reduce((ps, p) => ps + p.raw.split(/\s+/).length, 0),
        0
      )
      currentChapter.wordCount = wc
      currentChapter.readingMinutes = Math.max(1, Math.round(wc / 225))
      chapters.push(currentChapter)
    }
  }

  const totalWords = chapters.reduce((acc, c) => acc + c.wordCount, 0)

  cachedThesis = {
    title: 'Orientalism in Dune',
    subtitle:
      'A Literary Analysis of the Use of Orientalism and Orientalist Tropes in Frank Herbert’s Dune',
    author: 'Maurits Deman',
    course: 'TC 660H',
    program: 'Plan II Honors Program',
    university: 'The University of Texas at Austin',
    date: 'April 2025',
    supervisors: [
      {
        name: 'Dr. Michael P. Harney',
        department: 'Department of Spanish and Portuguese',
        role: 'Supervising Professor',
      },
      {
        name: 'Dr. Karen Grumberg',
        department: 'Department of Middle Eastern Studies',
        role: 'Second Reader',
      },
    ],
    totalWords,
    chapters,
    bibliography: {
      primary,
      secondary,
    },
    footnotes,
  }

  return cachedThesis
}

/**
 * Client-side presentation/document parser.
 * Converts uploaded PPTX, PDF, and DOCX files into structured ContentSection arrays.
 */

export type AnimationType = 'fade-up' | 'fade-in' | 'slide-left' | 'slide-right' | 'scale-up' | 'zoom'

export type ContentSection = {
  order: number
  title: string
  body: string        // HTML string
  bgColor: string     // background color for this section
  layout: 'default' | 'centered' | 'title-only'
  animation: AnimationType
}

const ANIMATIONS: AnimationType[] = ['fade-up', 'fade-in', 'slide-left', 'slide-right', 'scale-up', 'zoom']

function pickAnimation(index: number): AnimationType {
  // First section always fades up, then cycle through others
  if (index === 0) return 'fade-up'
  return ANIMATIONS[index % ANIMATIONS.length]
}

// ── Color palette for alternating section backgrounds ─────────
const SECTION_COLORS = [
  '#ffffff',
  '#f8fafc',
  '#f0f9ff',
  '#fefce8',
  '#f0fdf4',
  '#fdf2f8',
  '#eff6ff',
  '#faf5ff',
]

function pickColor(index: number): string {
  return SECTION_COLORS[index % SECTION_COLORS.length]
}

// ── PPTX Parser ──────────────────────────────────────────────
async function parsePPTX(file: File): Promise<ContentSection[]> {
  const JSZip = (await import('jszip')).default
  const arrayBuffer = await file.arrayBuffer()
  const zip = await JSZip.loadAsync(arrayBuffer)

  // Collect all slideN.xml entries, sorted by slide number
  const slideEntries: { num: number; path: string }[] = []
  zip.forEach((path) => {
    const match = path.match(/ppt\/slides\/slide(\d+)\.xml$/)
    if (match) {
      slideEntries.push({ num: parseInt(match[1]), path })
    }
  })
  slideEntries.sort((a, b) => a.num - b.num)

  const sections: ContentSection[] = []

  for (let i = 0; i < slideEntries.length; i++) {
    const entry = slideEntries[i]
    const xmlText = await zip.file(entry.path)?.async('text')
    if (!xmlText) continue

    const parser = new DOMParser()
    const doc = parser.parseFromString(xmlText, 'application/xml')

    // Extract all shape trees
    const spTreeNodes = doc.getElementsByTagName('p:spTree')
    if (spTreeNodes.length === 0) continue

    const spTree = spTreeNodes[0]
    const shapes = spTree.getElementsByTagName('p:sp')

    let titleText = ''
    const bodyParagraphs: string[] = []

    for (let s = 0; s < shapes.length; s++) {
      const shape = shapes[s]

      // Detect placeholder type
      const phNodes = shape.getElementsByTagName('p:ph')
      let phType = ''
      if (phNodes.length > 0) {
        phType = phNodes[0].getAttribute('type') || ''
      }

      // Extract text from this shape
      const paragraphs = shape.getElementsByTagName('a:p')
      const shapeText: string[] = []

      for (let p = 0; p < paragraphs.length; p++) {
        const runs = paragraphs[p].getElementsByTagName('a:t')
        let paraText = ''
        for (let r = 0; r < runs.length; r++) {
          paraText += runs[r].textContent || ''
        }
        if (paraText.trim()) {
          shapeText.push(paraText.trim())
        }
      }

      if (shapeText.length === 0) continue

      // Title placeholders
      if (phType === 'title' || phType === 'ctrTitle') {
        titleText = shapeText.join(' ')
      } else if (phType === 'subTitle') {
        // Subtitle goes into body
        bodyParagraphs.push(...shapeText)
      } else {
        // Body/content placeholder or any other text
        if (!titleText && shapeText.length > 0) {
          // If no title found yet, treat the first text as title
          titleText = shapeText[0]
          bodyParagraphs.push(...shapeText.slice(1))
        } else {
          bodyParagraphs.push(...shapeText)
        }
      }
    }

    // Build HTML body
    let bodyHtml = ''
    if (bodyParagraphs.length > 0) {
      // Check if content looks like bullet points
      const hasBullets = bodyParagraphs.some(p => /^\d+[\.\)]\s|^[-•·]\s/.test(p))
      if (hasBullets || bodyParagraphs.length > 2) {
        bodyHtml = '<ul>' + bodyParagraphs.map(p => {
          // Clean leading bullet characters
          const cleaned = p.replace(/^\d+[\.\)]\s*|^[-•·]\s*/, '')
          return `<li>${cleaned}</li>`
        }).join('') + '</ul>'
      } else {
        bodyHtml = bodyParagraphs.map(p => `<p>${p}</p>`).join('')
      }
    }

    const isOnlyTitle = !bodyHtml.trim()

    sections.push({
      order: i,
      title: titleText || `Slide ${i + 1}`,
      body: bodyHtml,
      bgColor: pickColor(i),
      layout: isOnlyTitle ? 'title-only' : bodyParagraphs.length <= 2 ? 'centered' : 'default',
      animation: pickAnimation(i),
    })
  }

  return sections
}

// ── PDF Parser ───────────────────────────────────────────────
async function parsePDF(file: File): Promise<ContentSection[]> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`

  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise

  const sections: ContentSection[] = []

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const textContent = await page.getTextContent()

    // Group text items by Y position to reconstruct lines
    const lines: { y: number; text: string; fontSize: number }[] = []

    for (const item of textContent.items) {
      if (!('str' in item)) continue
      const textItem = item as { str: string; transform: number[]; height: number }
      if (!textItem.str.trim()) continue

      const y = Math.round(textItem.transform[5])
      const fontSize = textItem.height || 12

      const existing = lines.find(l => Math.abs(l.y - y) < 3)
      if (existing) {
        existing.text += ' ' + textItem.str
      } else {
        lines.push({ y, text: textItem.str, fontSize })
      }
    }

    // Sort lines top to bottom (higher Y = higher on page in PDF coords)
    lines.sort((a, b) => b.y - a.y)

    if (lines.length === 0) continue

    // First line with largest font is likely the title
    const maxFontSize = Math.max(...lines.map(l => l.fontSize))
    const titleLineIdx = lines.findIndex(l => l.fontSize >= maxFontSize * 0.9)
    const titleLine = titleLineIdx >= 0 ? lines[titleLineIdx] : lines[0]

    const titleText = titleLine.text.trim()
    const bodyLines = lines.filter((_, idx) => idx !== titleLineIdx).map(l => l.text.trim()).filter(Boolean)

    let bodyHtml = ''
    if (bodyLines.length > 0) {
      if (bodyLines.length > 2) {
        bodyHtml = '<ul>' + bodyLines.map(l => {
          const cleaned = l.replace(/^\d+[\.\)]\s*|^[-•·]\s*/, '')
          return `<li>${cleaned}</li>`
        }).join('') + '</ul>'
      } else {
        bodyHtml = bodyLines.map(l => `<p>${l}</p>`).join('')
      }
    }

    sections.push({
      order: i - 1,
      title: titleText || `Page ${i}`,
      body: bodyHtml,
      bgColor: pickColor(i - 1),
      layout: !bodyHtml.trim() ? 'title-only' : bodyLines.length <= 2 ? 'centered' : 'default',
      animation: pickAnimation(i - 1),
    })
  }

  return sections
}

// ── DOCX Parser ──────────────────────────────────────────────
async function parseDOCX(file: File): Promise<ContentSection[]> {
  const mammoth = await import('mammoth')
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.convertToHtml({ arrayBuffer })
  const html = result.value

  // Parse HTML to split by headings
  const parser = new DOMParser()
  const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html')
  const container = doc.body.firstElementChild

  if (!container) {
    return [{
      order: 0,
      title: 'Document Content',
      body: html,
      bgColor: '#ffffff',
      layout: 'default',
      animation: 'fade-up',
    }]
  }

  const sections: ContentSection[] = []
  let currentTitle = ''
  let currentBody = ''
  let sectionIdx = 0

  for (let i = 0; i < container.children.length; i++) {
    const el = container.children[i]
    const tagName = el.tagName.toLowerCase()

    if (tagName === 'h1' || tagName === 'h2' || tagName === 'h3') {
      // Save previous section
      if (currentTitle || currentBody) {
        sections.push({
          order: sectionIdx,
          title: currentTitle || `Section ${sectionIdx + 1}`,
          body: currentBody,
          bgColor: pickColor(sectionIdx),
          layout: !currentBody.trim() ? 'title-only' : 'default',
          animation: pickAnimation(sectionIdx),
        })
        sectionIdx++
      }
      currentTitle = el.textContent?.trim() || ''
      currentBody = ''
    } else {
      currentBody += el.outerHTML
    }
  }

  // Push last section
  if (currentTitle || currentBody) {
    sections.push({
      order: sectionIdx,
      title: currentTitle || `Section ${sectionIdx + 1}`,
      body: currentBody,
      bgColor: pickColor(sectionIdx),
      layout: !currentBody.trim() ? 'title-only' : 'default',
      animation: pickAnimation(sectionIdx),
    })
  }

  // If no sections were created (no headings), create one big section
  if (sections.length === 0) {
    sections.push({
      order: 0,
      title: 'Document Content',
      body: html,
      bgColor: '#ffffff',
      layout: 'default',
      animation: 'fade-up',
    })
  }

  return sections
}

// ── Main Entrypoint ──────────────────────────────────────────
export async function parsePresentation(file: File): Promise<ContentSection[]> {
  const name = file.name.toLowerCase()

  if (name.endsWith('.pptx') || name.endsWith('.ppt')) {
    return parsePPTX(file)
  } else if (name.endsWith('.pdf')) {
    return parsePDF(file)
  } else if (name.endsWith('.docx') || name.endsWith('.doc')) {
    return parseDOCX(file)
  }

  throw new Error(`Unsupported file type: ${file.name}`)
}

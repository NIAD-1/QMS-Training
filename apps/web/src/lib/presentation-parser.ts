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

    // Classify each shape as title, subtitle, or body
    const titleTexts: string[] = []
    const subtitleTexts: string[] = []
    const bodyTexts: string[] = []

    for (let s = 0; s < shapes.length; s++) {
      const shape = shapes[s]

      // Detect placeholder type from <p:ph> element
      const phNodes = shape.getElementsByTagName('p:ph')
      let phType = ''
      let phIdx = -1
      if (phNodes.length > 0) {
        phType = (phNodes[0].getAttribute('type') || '').toLowerCase()
        phIdx = parseInt(phNodes[0].getAttribute('idx') || '-1')
      }

      // Extract ALL text from this shape (handles <a:r>, <a:fld>, <a:br>, etc.)
      const paragraphs = shape.getElementsByTagName('a:p')
      const shapeLines: string[] = []

      for (let p = 0; p < paragraphs.length; p++) {
        const para = paragraphs[p]
        let paraText = ''

        // Walk all child nodes to capture <a:r> runs and <a:fld> fields
        for (let c = 0; c < para.childNodes.length; c++) {
          const child = para.childNodes[c]
          if (child.nodeType !== 1) continue // Only element nodes
          const el = child as Element
          const tag = el.tagName || el.localName || ''

          if (tag === 'a:r' || tag === 'a:fld') {
            // Get text from <a:t> inside the run/field
            const tNodes = el.getElementsByTagName('a:t')
            for (let t = 0; t < tNodes.length; t++) {
              paraText += tNodes[t].textContent || ''
            }
          } else if (tag === 'a:br') {
            // Line break inside paragraph
            if (paraText.trim()) {
              shapeLines.push(paraText.trim())
              paraText = ''
            }
          }
        }

        if (paraText.trim()) {
          shapeLines.push(paraText.trim())
        }
      }

      if (shapeLines.length === 0) continue

      // Route text to the right bucket based on placeholder type
      const isTitle = phType === 'title' || phType === 'ctrtitle'
      const isSubtitle = phType === 'subtitle' || phType === 'subtl'
      // Body placeholders: type="body", or idx=1 with no type, or idx >= 1 with type "body"
      const isBody = phType === 'body' || phType === 'obj' || phType === 'txbody'
        || (phType === '' && phIdx >= 1)

      if (isTitle) {
        titleTexts.push(...shapeLines)
      } else if (isSubtitle) {
        subtitleTexts.push(...shapeLines)
      } else if (isBody || phIdx >= 1) {
        bodyTexts.push(...shapeLines)
      } else if (phType === '' && phIdx === -1) {
        // Free-form text box (no placeholder at all) — treat as body
        bodyTexts.push(...shapeLines)
      } else {
        // Any other placeholder type — treat as body
        bodyTexts.push(...shapeLines)
      }
    }

    // If no explicit title was found, promote the first body line
    let titleText = titleTexts.join(' ').trim()
    const allBodyParagraphs = [...subtitleTexts, ...bodyTexts]

    if (!titleText && allBodyParagraphs.length > 0) {
      titleText = allBodyParagraphs.shift()!
    }

    // Build HTML body
    let bodyHtml = ''
    if (allBodyParagraphs.length > 0) {
      const hasBullets = allBodyParagraphs.some(p => /^\d+[\.)\]]\s|^[-•·▪▸►]\s/.test(p))
      if (hasBullets || allBodyParagraphs.length > 2) {
        bodyHtml = '<ul>' + allBodyParagraphs.map(p => {
          const cleaned = p.replace(/^\d+[\.)\]]\s*|^[-•·▪▸►]\s*/, '')
          return `<li>${cleaned}</li>`
        }).join('') + '</ul>'
      } else {
        bodyHtml = allBodyParagraphs.map(p => `<p>${p}</p>`).join('')
      }
    }

    const isOnlyTitle = !bodyHtml.trim()

    sections.push({
      order: i,
      title: titleText || `Slide ${i + 1}`,
      body: bodyHtml,
      bgColor: pickColor(i),
      layout: isOnlyTitle ? 'title-only' : allBodyParagraphs.length <= 2 ? 'centered' : 'default',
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

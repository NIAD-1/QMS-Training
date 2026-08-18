import assert from 'node:assert/strict'
import { test } from 'node:test'

function formatM365Url(url, titleHint) {
  if (!url || typeof url !== 'string' || !url.trim()) {
    return {
      originalUrl: '',
      embedUrl: null,
      directLink: '#',
      isSharePointUrl: false,
      isStreamVideoUrl: false,
      isPdf: false,
      canBeFramed: false,
      titleHint,
    }
  }

  const trimmed = url.trim()
  const lower = trimmed.toLowerCase()
  const isSharePointUrl = lower.includes('sharepoint.com') || lower.includes('onedrive.live.com') || lower.includes('1drv.ms')
  const isStreamVideoUrl = lower.includes('stream.microsoft.com') || lower.includes('stream.azure-test.net') || (isSharePointUrl && (lower.includes(':v:') || lower.includes('.mp4') || lower.includes('.mov') || lower.includes('video')))
  const isPdf = lower.split('?')[0].endsWith('.pdf')

  let embedUrl = null

  if (isStreamVideoUrl) {
    if (lower.includes('stream.microsoft.com/embed/')) {
      embedUrl = trimmed
    } else if (isSharePointUrl) {
      if (trimmed.includes('/_layouts/15/embed.aspx')) {
        embedUrl = trimmed
      } else if (trimmed.includes('sourcedoc=')) {
        embedUrl = trimmed.includes('action=') ? trimmed : `${trimmed}&action=embedview`
      } else {
        embedUrl = trimmed
      }
    } else {
      embedUrl = trimmed
    }
  } else if (isSharePointUrl) {
    if (trimmed.includes('/_layouts/15/embed.aspx') || trimmed.includes('action=embedview') || trimmed.includes('action=interactivepreview')) {
      embedUrl = trimmed
    } else if (trimmed.includes('sourcedoc=')) {
      embedUrl = `${trimmed}&action=embedview`
    } else if (isPdf) {
      embedUrl = trimmed
    } else {
      embedUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(trimmed)}`
    }
  } else {
    if (isPdf) {
      embedUrl = trimmed
    } else if (lower.startsWith('http://') || lower.startsWith('https://')) {
      embedUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(trimmed)}`
    } else {
      embedUrl = trimmed
    }
  }

  return {
    originalUrl: trimmed,
    embedUrl,
    directLink: trimmed,
    isSharePointUrl,
    isStreamVideoUrl,
    isPdf,
    canBeFramed: true,
    titleHint,
  }
}

test('formatM365Url - handles null and empty URLs gracefully', () => {
  const result = formatM365Url(null)
  assert.equal(result.originalUrl, '')
  assert.equal(result.embedUrl, null)
  assert.equal(result.directLink, '#')
})

test('formatM365Url - transforms Office Web Viewer URLs correctly', () => {
  const inputUrl = 'https://nafdacng.sharepoint.com/sites/QMS/Documents/ISO9001.pptx'
  const result = formatM365Url(inputUrl)
  assert.equal(result.isSharePointUrl, true)
  assert.equal(result.isPdf, false)
  assert.match(result.embedUrl || '', /view.officeapps.live.com/)
})

test('formatM365Url - handles Stream video URLs', () => {
  const inputUrl = 'https://stream.microsoft.com/embed/12345'
  const result = formatM365Url(inputUrl)
  assert.equal(result.isStreamVideoUrl, true)
  assert.equal(result.embedUrl, inputUrl)
})

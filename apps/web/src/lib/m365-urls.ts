/**
 * Microsoft 365 & SharePoint URL Utility
 * 
 * Provides robust URL parsing, embed link formatting, and fallback handling for:
 * - Microsoft Stream (Stream on SharePoint & classic Stream)
 * - SharePoint & OneDrive presentation slide decks (PPTX, PDF)
 * - Office Web Viewer integration
 */

export type M365UrlInfo = {
  originalUrl: string
  embedUrl: string | null
  directLink: string
  isSharePointUrl: boolean
  isStreamVideoUrl: boolean
  isPdf: boolean
  canBeFramed: boolean
  titleHint?: string
}

/**
 * Format and normalize Microsoft Stream and SharePoint links for iframe embedding or direct opening.
 */
export function formatM365Url(url: string | null | undefined, titleHint?: string): M365UrlInfo {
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

  let trimmed = url.trim()
  // Automatically extract URL if user pasted full <iframe src="..."> code
  const iframeMatch = trimmed.match(/src=["']([^"']+)["']/i)
  if (iframeMatch && iframeMatch[1]) {
    trimmed = iframeMatch[1].trim()
  }

  const lower = trimmed.toLowerCase()
  const isSharePointUrl = lower.includes('sharepoint.com') || lower.includes('onedrive.live.com') || lower.includes('1drv.ms')
  const isStreamVideoUrl = lower.includes('stream.microsoft.com') || lower.includes('stream.azure-test.net') || (isSharePointUrl && (lower.includes(':v:') || lower.includes('.mp4') || lower.includes('.mov') || lower.includes('video')))
  const isPdf = lower.split('?')[0].endsWith('.pdf')

  let embedUrl: string | null = null
  const canBeFramed = true

  if (isStreamVideoUrl) {
    if (lower.includes('stream.microsoft.com/embed/')) {
      embedUrl = trimmed.includes('?') ? `${trimmed}&showTitle=false&showComments=false` : `${trimmed}?showTitle=false&showComments=false`
    } else if (isSharePointUrl) {
      if (trimmed.includes('/_layouts/15/embed.aspx')) {
        embedUrl = trimmed.includes('?') ? `${trimmed}&showTitle=false&showComments=false` : `${trimmed}?showTitle=false&showComments=false`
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
    } else if (
      lower.includes('/embed') ||
      lower.includes('docs.google.com/presentation') ||
      lower.includes('canva.com') ||
      lower.includes('gamma.app') ||
      lower.includes('sway.office.com') ||
      lower.includes('sway.cloud.microsoft') ||
      lower.includes('slideshare.net')
    ) {
      embedUrl = trimmed
    } else if (lower.endsWith('.ppt') || lower.endsWith('.pptx') || lower.endsWith('.doc') || lower.endsWith('.docx')) {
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
    canBeFramed,
    titleHint,
  }
}

/**
 * Format a Stream embed URL safely.
 */
export function formatStreamEmbedUrl(url: string | null | undefined): string | null {
  const info = formatM365Url(url)
  return info.embedUrl
}

/**
 * Format an Office document embed URL safely.
 */
export function formatOfficeEmbedUrl(url: string | null | undefined): string | null {
  const info = formatM365Url(url)
  return info.embedUrl
}

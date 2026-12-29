export const MAX_FILE_SIZE = 20 * 1024 * 1024

/** Same list as the `documents` storage bucket (migration 035). */
const MIME_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
  csv: 'text/csv',
}

export const ACCEPTED_FILES = Object.keys(MIME_TYPES)
  .map((extension) => `.${extension}`)
  .join(',')

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : ''
}

/** Browsers disagree on the type of Office and CSV files, so it comes from the extension. */
export function mimeTypeOf(name: string): string | undefined {
  return MIME_TYPES[extensionOf(name)]
}

export function fileProblem(file: { name: string; size: number }): string | null {
  if (!mimeTypeOf(file.name)) return 'Format non accepté. Utilisez un PDF, une image ou un fichier Office.'
  if (file.size === 0) return 'Ce fichier est vide.'
  if (file.size > MAX_FILE_SIZE) return 'Fichier trop volumineux (20 Mo maximum).'
  return null
}

export function formatFileSize(bytes: number | null): string {
  if (bytes === null) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`
  return `${(bytes / 1024 / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`
}

/** Name of the downloaded file: the title, with the extension of the stored file. */
export function downloadName(document: { title: string; file_url: string }): string {
  const title = document.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'document'
  const extension = extensionOf(document.file_url)
  return !extension || extensionOf(title) === extension ? title : `${title}.${extension}`
}

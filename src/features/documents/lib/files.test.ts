import { describe, expect, it } from 'vitest'
import { downloadName, extensionOf, fileProblem, formatFileSize, MAX_FILE_SIZE, mimeTypeOf } from './files'

describe('fileProblem', () => {
  it('accepts a PDF whatever the case of its extension', () => {
    expect(fileProblem({ name: 'Convention.PDF', size: 1000 })).toBeNull()
  })

  it('refuses web pages, vector images and files without extension', () => {
    for (const name of ['page.html', 'logo.svg', 'fichier', '.pdf']) {
      expect(fileProblem({ name, size: 1000 })).toMatch(/Format/)
    }
  })

  it('refuses empty and oversized files', () => {
    expect(fileProblem({ name: 'a.pdf', size: 0 })).toMatch(/vide/)
    expect(fileProblem({ name: 'a.pdf', size: MAX_FILE_SIZE })).toBeNull()
    expect(fileProblem({ name: 'a.pdf', size: MAX_FILE_SIZE + 1 })).toMatch(/volumineux/)
  })
})

describe('file helpers', () => {
  it('reads the extension and type', () => {
    expect(extensionOf('cv.final.docx')).toBe('docx')
    expect(mimeTypeOf('liste.csv')).toBe('text/csv')
  })

  it('names the download after the title', () => {
    expect(downloadName({ title: 'Diplôme 2025', file_url: 'org/id.pdf' })).toBe('Diplôme 2025.pdf')
    expect(downloadName({ title: 'cv.pdf', file_url: 'org/id.pdf' })).toBe('cv.pdf')
    expect(downloadName({ title: 'a/b', file_url: 'org/id.pdf' })).toBe('a b.pdf')
  })

  it('formats sizes', () => {
    expect(formatFileSize(10)).toBe('1 Ko')
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe('1,5 Mo')
  })
})

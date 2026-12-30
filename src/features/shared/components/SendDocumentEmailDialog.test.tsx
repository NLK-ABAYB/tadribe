import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SendDocumentEmailDialog } from './SendDocumentEmailDialog'

const { send, toastError } = vi.hoisted(() => ({ send: vi.fn(), toastError: vi.fn() }))

vi.mock('../hooks/use-send-document-email', () => ({
  useSendDocumentEmail: () => ({ mutateAsync: send, isPending: false }),
}))
vi.mock('@/features/email/hooks/use-email-templates', () => ({ useEmailTemplates: () => ({ data: [] }) }))
vi.mock('sonner', () => ({ toast: { error: toastError, success: vi.fn() } }))

function open() {
  render(
    <SendDocumentEmailDialog
      open
      onClose={vi.fn()}
      documentType="devis"
      documentId="q1"
      pdfFilename="devis.pdf"
      buildPdfBlob={async () => new Blob(['pdf'])}
      defaultTo="client@exemple.fr"
      defaultSubject="Devis"
      defaultBody="Bonjour"
    />,
  )
}

describe('SendDocumentEmailDialog', () => {
  beforeEach(() => {
    send.mockReset().mockResolvedValue({ ok: true })
    toastError.mockReset()
  })

  it('refuses an incomplete copy address before sending', async () => {
    open()
    await userEvent.type(screen.getByPlaceholderText('copie@domaine.fr'), 'n.l')
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer' }))
    expect(toastError).toHaveBeenCalledWith(expect.stringContaining('CC'))
    expect(send).not.toHaveBeenCalled()
  })

  it('sends without a copy when the field is empty', async () => {
    open()
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer' }))
    await waitFor(() => expect(send).toHaveBeenCalled())
    expect(send.mock.calls[0][0]).toMatchObject({ to: 'client@exemple.fr', cc: undefined })
  })
})

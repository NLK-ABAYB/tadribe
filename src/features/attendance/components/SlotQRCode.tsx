import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { buildSigningUrl } from '../lib/qr'

interface SlotQRCodeProps {
  token: string
  /** Canvas pixel size. Default 220. */
  size?: number
  /** Where to render the signing URL under the QR. Default true. */
  showUrl?: boolean
}

/**
 * Renders a QR code pointing to /emargement/:token. The QR is drawn to a
 * canvas by the `qrcode` lib so it works offline and the trainer can save it
 * to their phone / project it on the wall.
 */
export function SlotQRCode({ token, size = 220, showUrl = true }: SlotQRCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [url, setUrl] = useState('')

  useEffect(() => {
    const target = buildSigningUrl(token)
    setUrl(target)
    const canvas = canvasRef.current
    if (!canvas) return
    QRCode.toCanvas(canvas, target, { width: size, margin: 1, errorCorrectionLevel: 'M' }).catch(
      (err) => {
        console.warn('[SlotQRCode] failed to render', err)
      },
    )
  }, [token, size])

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Lien copié')
    } catch {
      toast.error('Impossible de copier')
    }
  }

  function downloadPng() {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) return
      const link = document.createElement('a')
      const href = URL.createObjectURL(blob)
      link.href = href
      link.download = `emargement-${token.slice(0, 8)}.png`
      link.click()
      URL.revokeObjectURL(href)
    })
  }

  return (
    <div className="inline-flex flex-col items-center gap-2">
      <canvas ref={canvasRef} className="rounded border bg-white" />
      {showUrl && (
        <div className="w-full flex items-center gap-1.5">
          <code className="flex-1 truncate text-[10px] font-mono text-muted-foreground px-2">{url}</code>
          <Button variant="ghost" size="icon" onClick={copyUrl} title="Copier le lien">
            <Copy className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={downloadPng} title="Télécharger le QR">
            <Download className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  )
}

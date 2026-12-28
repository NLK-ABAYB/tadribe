import { useEffect, useRef } from 'react'
import QRCode from 'qrcode'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

interface LinkQRCodeProps {
  url: string
  filename: string
  /** Canvas pixel size. */
  size?: number
  showUrl?: boolean
}

/** QR code drawn locally, with buttons to copy the link and save the image. */
export function LinkQRCode({ url, filename, size = 220, showUrl = true }: LinkQRCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    QRCode.toCanvas(canvas, url, { width: size, margin: 1, errorCorrectionLevel: 'M' }).catch(
      (err) => {
        console.warn('[LinkQRCode] failed to render', err)
      },
    )
  }, [url, size])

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
      link.download = filename
      link.click()
      URL.revokeObjectURL(href)
    })
  }

  return (
    <div className="inline-flex max-w-full flex-col items-center gap-2">
      <canvas ref={canvasRef} className="rounded border bg-white" />
      {showUrl && (
        <div className="w-full flex items-center gap-1.5">
          <code className="flex-1 truncate text-[10px] font-mono text-muted-foreground px-2">{url}</code>
          <Button variant="ghost" size="icon" onClick={copyUrl} title="Copier le lien" aria-label="Copier le lien">
            <Copy className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={downloadPng} title="Télécharger le QR" aria-label="Télécharger le QR">
            <Download className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  )
}

import { LinkQRCode } from '@/components/shared/LinkQRCode'
import { buildSigningUrl } from '../lib/qr'

interface SlotQRCodeProps {
  token: string
  size?: number
  showUrl?: boolean
}

/** QR code pointing to /emargement/:token. */
export function SlotQRCode({ token, ...props }: SlotQRCodeProps) {
  return <LinkQRCode url={buildSigningUrl(token)} filename={`emargement-${token.slice(0, 8)}.png`} {...props} />
}

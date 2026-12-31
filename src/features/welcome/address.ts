export function addressLine(location: { name: string; address: unknown } | null): string | null {
  if (!location) return null
  const address = (typeof location.address === 'object' ? location.address : null) as Record<string, string | undefined> | null
  const city = [address?.postal_code, address?.city].filter(Boolean).join(' ')
  return [location.name, address?.street, city].filter(Boolean).join(', ')
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

const encoder = new TextEncoder()

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  bytes.forEach(byte => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

export async function sha256(input: string): Promise<string> {
  if (!crypto?.subtle) return input
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input))
  return toBase64(new Uint8Array(digest))
}

export function createSalt(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return toBase64(bytes)
}

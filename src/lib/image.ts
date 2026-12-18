const RESIZABLE = ['image/jpeg', 'image/png', 'image/webp']

/** Shrinks big phone photos (max 2400 px, JPEG) to save storage; PDFs and small files pass through. */
export async function prepareUpload(file: File): Promise<File> {
  if (!RESIZABLE.includes(file.type) || file.size < 2_500_000 || !('createImageBitmap' in window)) return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 2400 / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return file
  }
}

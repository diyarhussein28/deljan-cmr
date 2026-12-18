import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Camera, Download, ExternalLink, FileImage, FileText, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { useUserId } from '../auth/AuthProvider'
import { fetchDocuments, removeDocument, signedUrl, uploadDocument } from '../data/api'
import { errorMessage } from '../lib/errors'
import { formatBytes, formatDate } from '../lib/format'
import { prepareUpload } from '../lib/image'
import type { DocumentFile } from '../lib/types'
import { Button, IconButton } from './ui/Button'
import { useConfirm } from './ui/confirm'
import { Spinner } from './ui/Spinner'

const MAX = 20 * 1024 * 1024
const ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif,.pdf,.jpg,.jpeg,.png,.heic'

export function Documents({ clientId, contractId }: { clientId: string; contractId?: string }) {
  const userId = useUserId()
  const qc = useQueryClient()
  const confirm = useConfirm()
  const fileInput = useRef<HTMLInputElement>(null)
  const cameraInput = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(0)

  const key = ['documents', clientId]
  const docsQ = useQuery({ queryKey: key, queryFn: () => fetchDocuments(clientId) })
  const docs = (docsQ.data ?? []).filter((d) => !contractId || d.contract_id === contractId)

  async function onFiles(list: FileList | null) {
    if (!list?.length) return
    const files = [...list]
    setUploading((n) => n + files.length)
    for (const original of files) {
      try {
        const file = await prepareUpload(original)
        if (file.size > MAX) throw new Error('Payload too large')
        const doc = await uploadDocument(userId, clientId, contractId ?? null, file)
        qc.setQueryData<DocumentFile[]>(key, (old = []) => [doc, ...old])
        toast.success(`Hochgeladen: ${doc.file_name}`)
      } catch (e) {
        toast.error(`${original.name}: ${errorMessage(e)}`)
      } finally {
        setUploading((n) => n - 1)
      }
    }
  }

  async function open(doc: DocumentFile, download: boolean) {
    // Open the tab synchronously so mobile browsers do not block it as a pop-up.
    const win = download ? null : window.open('', '_blank')
    try {
      const url = await signedUrl('documents', doc.storage_path, download ? doc.file_name : undefined)
      if (win) win.location.href = url
      else window.location.href = url
    } catch (e) {
      win?.close()
      toast.error(errorMessage(e))
    }
  }

  async function onDelete(doc: DocumentFile) {
    const ok = await confirm({
      title: 'Dokument löschen?',
      text: `„${doc.file_name}“ wird endgültig gelöscht.`,
      confirmLabel: 'Löschen',
      danger: true,
    })
    if (!ok) return
    try {
      await removeDocument(doc)
      qc.setQueryData<DocumentFile[]>(key, (old = []) => old.filter((d) => d.id !== doc.id))
      toast.success('Dokument gelöscht')
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <Button size="sm" icon={<Upload className="size-4" />} onClick={() => fileInput.current?.click()}>
          Datei hochladen
        </Button>
        <Button size="sm" icon={<Camera className="size-4" />} onClick={() => cameraInput.current?.click()}>
          Foto aufnehmen
        </Button>
        {uploading > 0 && (
          <span className="inline-flex items-center gap-2 text-sm text-muted">
            <Spinner className="size-4" /> Lädt hoch …
          </span>
        )}
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPT}
          multiple
          hidden
          onChange={(e) => {
            void onFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            void onFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {docsQ.isPending ? (
        <Spinner className="size-5 text-muted" />
      ) : docs.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong px-4 py-5 text-center text-sm text-muted">
          Noch keine Dokumente. Lade Verträge oder Ausweise als PDF oder Foto hoch – sie werden privat und verschlüsselt
          gespeichert.
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center gap-3 px-3 py-2.5">
              <span className="text-muted">
                {d.mime_type === 'application/pdf' ? <FileText className="size-5" /> : <FileImage className="size-5" />}
              </span>
              <button type="button" onClick={() => void open(d, false)} className="min-w-0 flex-1 text-left">
                <span className="block truncate text-sm font-medium hover:underline">{d.file_name}</span>
                <span className="block text-[12px] text-muted">
                  {formatDate(d.created_at)} {d.size_bytes ? `– ${formatBytes(d.size_bytes)}` : ''}
                </span>
              </button>
              <IconButton label="Öffnen" onClick={() => void open(d, false)}>
                <ExternalLink className="size-4" />
              </IconButton>
              <IconButton label="Herunterladen" onClick={() => void open(d, true)}>
                <Download className="size-4" />
              </IconButton>
              <IconButton label="Löschen" onClick={() => void onDelete(d)} className="hover:text-open">
                <Trash2 className="size-4" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

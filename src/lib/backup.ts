import { fetchAll } from '../data/api'
import { supabase } from './supabase'
import type { Client, Contract, DocumentFile } from './types'

export interface BackupFile {
  app: 'deljan-crm'
  version: 1
  created_at: string
  clients: Client[]
  contracts: Contract[]
  documents: DocumentFile[]
}

export async function buildBackup(): Promise<BackupFile> {
  const [clients, contracts, documents] = await Promise.all([
    fetchAll<Client>('clients'),
    fetchAll<Contract>('contracts'),
    fetchAll<DocumentFile>('documents'),
  ])
  return { app: 'deljan-crm', version: 1, created_at: new Date().toISOString(), clients, contracts, documents }
}

export function parseBackup(text: string): BackupFile {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Die Datei ist kein gültiges Backup (kein JSON).')
  }
  const b = data as Partial<BackupFile>
  if (b?.app !== 'deljan-crm' || !Array.isArray(b.clients) || !Array.isArray(b.contracts))
    throw new Error('Die Datei ist kein Deljan-CRM-Backup.')
  return { documents: [], ...b } as BackupFile
}

async function upsertChunks(table: string, rows: object[]) {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await supabase.from(table).upsert(rows.slice(i, i + 500), { onConflict: 'id' })
    if (error) throw error
  }
}

/** Upserts everything by id; nothing that exists now is deleted. */
export async function restoreBackup(b: BackupFile, userId: string) {
  const mine = <T extends { user_id: string }>(rows: T[]) => rows.map((r) => ({ ...r, user_id: userId }))
  await upsertChunks('clients', mine(b.clients))
  await upsertChunks('contracts', mine(b.contracts))
  if (b.documents.length) await upsertChunks('documents', mine(b.documents))
  return { clients: b.clients.length, contracts: b.contracts.length, documents: b.documents.length }
}

export async function listServerBackups(userId: string) {
  const { data, error } = await supabase.storage
    .from('backups')
    .list(userId, { limit: 30, sortBy: { column: 'name', order: 'desc' } })
  if (error) throw error
  return (data ?? []).filter((f) => f.name.endsWith('.json'))
}

import { supabase } from '../lib/supabase'
import type { Client, ClientInput, Contract, ContractInput, DocumentFile } from '../lib/types'

const PAGE = 1000

/** Supabase returns at most 1000 rows per request, so page through everything. */
export async function fetchAll<T>(table: string): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) throw error
    out.push(...((data ?? []) as T[]))
    if (!data || data.length < PAGE) return out
  }
}

export const fetchClients = () => fetchAll<Client>('clients')
export const fetchContracts = () => fetchAll<Contract>('contracts')

export async function insertClient(input: ClientInput): Promise<Client> {
  const { data, error } = await supabase.from('clients').insert(input).select().single()
  if (error) throw error
  return data as Client
}

export async function patchClient(id: string, patch: Partial<ClientInput>): Promise<Client> {
  const { data, error } = await supabase.from('clients').update(patch).eq('id', id).select().single()
  if (error) throw error
  return data as Client
}

export async function insertContract(clientId: string, input: ContractInput): Promise<Contract> {
  const { data, error } = await supabase
    .from('contracts')
    .insert({ ...input, client_id: clientId })
    .select()
    .single()
  if (error) throw error
  return data as Contract
}

export async function patchContract(id: string, patch: Partial<Contract>): Promise<Contract> {
  const { data, error } = await supabase.from('contracts').update(patch).eq('id', id).select().single()
  if (error) throw error
  return data as Contract
}

export async function removeContract(id: string): Promise<void> {
  const { error } = await supabase.from('contracts').delete().eq('id', id)
  if (error) throw error
}

/** Deletes the client's files from storage first; rows cascade in the database. */
export async function removeClient(id: string): Promise<void> {
  const docs = await fetchDocuments(id)
  if (docs.length) {
    const { error } = await supabase.storage.from('documents').remove(docs.map((d) => d.storage_path))
    if (error) throw error
  }
  const { error } = await supabase.from('clients').delete().eq('id', id)
  if (error) throw error
}

export async function fetchDocuments(clientId: string): Promise<DocumentFile[]> {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as DocumentFile[]
}

function safeFileName(name: string): string {
  const cleaned = name.normalize('NFKD').replace(/[^\w.\-]+/g, '_').replace(/_+/g, '_')
  return cleaned.slice(-80) || 'datei'
}

export async function uploadDocument(
  userId: string,
  clientId: string,
  contractId: string | null,
  file: File,
): Promise<DocumentFile> {
  const path = `${userId}/${clientId}/${crypto.randomUUID()}-${safeFileName(file.name)}`
  const { error: upErr } = await supabase.storage
    .from('documents')
    .upload(path, file, { contentType: file.type || undefined, upsert: false })
  if (upErr) throw upErr
  const { data, error } = await supabase
    .from('documents')
    .insert({
      client_id: clientId,
      contract_id: contractId,
      storage_path: path,
      file_name: file.name,
      mime_type: file.type || null,
      size_bytes: file.size,
    })
    .select()
    .single()
  if (error) {
    await supabase.storage.from('documents').remove([path])
    throw error
  }
  return data as DocumentFile
}

export async function removeDocument(doc: DocumentFile): Promise<void> {
  const { error: sErr } = await supabase.storage.from('documents').remove([doc.storage_path])
  if (sErr) throw sErr
  const { error } = await supabase.from('documents').delete().eq('id', doc.id)
  if (error) throw error
}

export async function signedUrl(bucket: 'documents' | 'backups', path: string, download?: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, 120, download ? { download } : undefined)
  if (error) throw error
  return data.signedUrl
}

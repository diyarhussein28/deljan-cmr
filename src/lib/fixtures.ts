// Test helpers: build ContractRow objects with sensible defaults.
import type { Client, Contract, ContractRow } from './types'

let seq = 0

export function makeClient(over: Partial<Client> = {}): Client {
  seq += 1
  return {
    id: `client-${seq}`,
    user_id: 'u1',
    full_name: `Kunde ${seq}`,
    client_type: 'privat',
    phone: '0176 1234567',
    email: null,
    address: null,
    notes: null,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
    ...over,
  }
}

export function makeRow(over: Partial<Contract> = {}, client: Partial<Client> = {}): ContractRow {
  seq += 1
  const c = makeClient(client)
  return {
    id: `contract-${seq}`,
    user_id: 'u1',
    client_id: c.id,
    category: 'strom',
    sub_category: null,
    status: 'offen',
    provider_name: null,
    contract_number: null,
    premium_amount: null,
    commission: null,
    follow_up_at: null,
    follow_up_done: false,
    follow_up_notified_at: null,
    notes: null,
    closed_at: null,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
    ...over,
    client: c,
  }
}

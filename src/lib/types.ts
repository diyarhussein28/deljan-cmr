export type ClientType = 'privat' | 'selbststaendig'
export type Category =
  | 'strom'
  | 'gas'
  | 'kfz'
  | 'krankenversicherung'
  | 'invest'
  | 'haftpflicht_glas_sonstige'
export type Status = 'offen' | 'abgeschlossen'

export interface Client {
  id: string
  user_id: string
  full_name: string
  client_type: ClientType
  phone: string
  email: string | null
  address: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Contract {
  id: string
  user_id: string
  client_id: string
  category: Category
  sub_category: string | null
  status: Status
  provider_name: string | null
  contract_number: string | null
  premium_amount: number | null
  commission: number | null
  follow_up_at: string | null
  follow_up_done: boolean
  follow_up_notified_at: string | null
  notes: string | null
  closed_at: string | null
  created_at: string
  updated_at: string
}

export interface DocumentFile {
  id: string
  user_id: string
  client_id: string
  contract_id: string | null
  storage_path: string
  file_name: string
  mime_type: string | null
  size_bytes: number | null
  created_at: string
}

/** A contract joined with its client — the unit every list, folder and stat works on. */
export type ContractRow = Contract & { client: Client }

export type ClientInput = Pick<Client, 'full_name' | 'client_type' | 'phone'> &
  Partial<Pick<Client, 'email' | 'address' | 'notes'>>

export type ContractInput = Pick<Contract, 'category'> &
  Partial<
    Pick<
      Contract,
      | 'sub_category'
      | 'status'
      | 'provider_name'
      | 'contract_number'
      | 'premium_amount'
      | 'commission'
      | 'follow_up_at'
      | 'follow_up_done'
      | 'notes'
    >
  >

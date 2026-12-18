import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import type { Client, ClientInput, Contract, ContractInput, ContractRow, Status } from '../lib/types'
import {
  fetchClients,
  fetchContracts,
  insertClient,
  insertContract,
  patchClient,
  patchContract,
  removeClient,
  removeContract,
} from './api'

export const CLIENTS_KEY = ['clients'] as const
export const CONTRACTS_KEY = ['contracts'] as const

/** Everything the app shows comes from these two cached lists. */
export function useCrmData() {
  const clientsQ = useQuery({ queryKey: CLIENTS_KEY, queryFn: fetchClients })
  const contractsQ = useQuery({ queryKey: CONTRACTS_KEY, queryFn: fetchContracts })

  const clients = useMemo(() => clientsQ.data ?? [], [clientsQ.data])
  const contracts = useMemo(() => contractsQ.data ?? [], [contractsQ.data])

  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients])

  const rows = useMemo<ContractRow[]>(() => {
    const out: ContractRow[] = []
    for (const k of contracts) {
      const client = clientById.get(k.client_id)
      if (client) out.push({ ...k, client })
    }
    return out
  }, [contracts, clientById])

  return {
    clients,
    contracts,
    rows,
    clientById,
    isLoading: clientsQ.isPending || contractsQ.isPending,
    error: clientsQ.error ?? contractsQ.error,
    refetch: () => Promise.all([clientsQ.refetch(), contractsQ.refetch()]),
  }
}

export function useCrmActions() {
  const qc = useQueryClient()

  const putClient = useCallback(
    (c: Client) =>
      qc.setQueryData<Client[]>(CLIENTS_KEY, (old = []) =>
        old.some((x) => x.id === c.id) ? old.map((x) => (x.id === c.id ? c : x)) : [...old, c],
      ),
    [qc],
  )
  const putContract = useCallback(
    (k: Contract) =>
      qc.setQueryData<Contract[]>(CONTRACTS_KEY, (old = []) =>
        old.some((x) => x.id === k.id) ? old.map((x) => (x.id === k.id ? k : x)) : [...old, k],
      ),
    [qc],
  )

  const createClientWithContract = useCallback(
    async (client: ClientInput | { existingId: string }, contract: ContractInput | null) => {
      let clientId: string
      if ('existingId' in client) clientId = client.existingId
      else {
        const c = await insertClient(client)
        putClient(c)
        clientId = c.id
      }
      const k = contract ? await insertContract(clientId, contract) : null
      if (k) putContract(k)
      return { clientId, contractId: k?.id ?? null }
    },
    [putClient, putContract],
  )

  const createContract = useCallback(
    async (clientId: string, input: ContractInput) => {
      const k = await insertContract(clientId, input)
      putContract(k)
      return k
    },
    [putContract],
  )

  const updateContract = useCallback(
    async (id: string, patch: Partial<Contract>) => {
      const k = await patchContract(id, patch)
      putContract(k)
      return k
    },
    [putContract],
  )

  /** Optimistic: the contract jumps folders immediately, the server then confirms closed_at. */
  const setStatus = useCallback(
    async (id: string, status: Status, extra: Partial<Contract> = {}) => {
      const prev = qc.getQueryData<Contract[]>(CONTRACTS_KEY)
      qc.setQueryData<Contract[]>(CONTRACTS_KEY, (old = []) =>
        old.map((x) =>
          x.id === id
            ? {
                ...x,
                ...extra,
                status,
                closed_at: status === 'abgeschlossen' ? (x.closed_at ?? new Date().toISOString()) : null,
              }
            : x,
        ),
      )
      try {
        const k = await patchContract(id, { status, ...extra })
        putContract(k)
        return k
      } catch (e) {
        qc.setQueryData(CONTRACTS_KEY, prev)
        throw e
      }
    },
    [qc, putContract],
  )

  const deleteContract = useCallback(
    async (id: string) => {
      await removeContract(id)
      qc.setQueryData<Contract[]>(CONTRACTS_KEY, (old = []) => old.filter((x) => x.id !== id))
    },
    [qc],
  )

  const updateClient = useCallback(
    async (id: string, patch: Partial<ClientInput>) => {
      const c = await patchClient(id, patch)
      putClient(c)
      return c
    },
    [putClient],
  )

  const deleteClient = useCallback(
    async (id: string) => {
      await removeClient(id)
      qc.setQueryData<Client[]>(CLIENTS_KEY, (old = []) => old.filter((x) => x.id !== id))
      qc.setQueryData<Contract[]>(CONTRACTS_KEY, (old = []) => old.filter((x) => x.client_id !== id))
      qc.removeQueries({ queryKey: ['documents', id] })
    },
    [qc],
  )

  return {
    createClientWithContract,
    createContract,
    updateContract,
    setStatus,
    deleteContract,
    updateClient,
    deleteClient,
  }
}

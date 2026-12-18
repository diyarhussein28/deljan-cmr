import { ChevronDown, UserCheck } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { useCrmActions, useCrmData } from '../data/store'
import { CLIENT_TYPES } from '../lib/constants'
import { errorMessage } from '../lib/errors'
import { normalizePhone } from '../lib/phone'
import type { Category, ClientType, Status } from '../lib/types'
import { useHotkeys } from '../lib/useHotkeys'
import {
  CategoryPicker,
  ClientExtraFields,
  ClientMainFields,
  ContractDetailFields,
  StatusPicker,
  emptyClientDraft,
  emptyContractDraft,
  knownProviders,
  parseClientDraft,
  parseContractDraft,
  type DraftErrors,
} from './forms'
import { Button } from './ui/Button'
import { Modal } from './ui/Modal'

export interface QuickAddOptions {
  /** Add a contract to this existing client instead of creating a new one. */
  clientId?: string
  category?: Category
  status?: Status
  clientType?: ClientType
}

const QuickAddContext = createContext<(o?: QuickAddOptions) => void>(() => {})

export function useQuickAdd() {
  return useContext(QuickAddContext)
}

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<QuickAddOptions | null>(null)
  const [params, setParams] = useSearchParams()
  const open = useCallback((o: QuickAddOptions = {}) => setOpts(o), [])

  useHotkeys(useMemo(() => ({ n: () => open() }), [open]))

  // Home-screen shortcut "Schnell anlegen" opens /?new=1
  useEffect(() => {
    if (params.get('new') === '1') {
      open()
      params.delete('new')
      setParams(params, { replace: true })
    }
  }, [params, setParams, open])

  return (
    <QuickAddContext.Provider value={open}>
      {children}
      <Modal
        open={!!opts}
        onClose={() => setOpts(null)}
        title={opts?.clientId ? 'Neuer Vertrag' : 'Schnell anlegen'}
        size="lg"
      >
        {opts && <QuickAddForm opts={opts} onDone={() => setOpts(null)} />}
      </Modal>
    </QuickAddContext.Provider>
  )
}

function QuickAddForm({ opts, onDone }: { opts: QuickAddOptions; onDone: () => void }) {
  const { clients, contracts, clientById } = useCrmData()
  const { createClientWithContract } = useCrmActions()
  const navigate = useNavigate()

  const fixedClient = opts.clientId ? clientById.get(opts.clientId) : undefined
  const [client, setClient] = useState(() => emptyClientDraft({ client_type: opts.clientType ?? 'privat' }))
  const [contract, setContract] = useState(() =>
    emptyContractDraft({ category: opts.category ?? 'strom', status: opts.status ?? 'offen' }),
  )
  const [showDetails, setShowDetails] = useState(false)
  const [forceNew, setForceNew] = useState(false)
  const [errors, setErrors] = useState<DraftErrors>({})
  const [busy, setBusy] = useState(false)

  const providers = useMemo(() => knownProviders(contracts), [contracts])

  const duplicate = useMemo(() => {
    if (fixedClient) return undefined
    const n = normalizePhone(client.phone)
    if (n.length < 8) return undefined
    return clients.find((c) => normalizePhone(c.phone) === n)
  }, [client.phone, clients, fixedClient])

  const attachTo = fixedClient ?? (duplicate && !forceNew ? duplicate : undefined)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const c = parseClientDraft(client)
    const k = parseContractDraft(contract)
    const errs: DraftErrors = { ...k.errors, ...(attachTo ? {} : c.errors) }
    setErrors(errs)
    if (Object.keys(errs).length) {
      if (errs.premium || errs.commission || errs.email) setShowDetails(true)
      return
    }
    setBusy(true)
    try {
      const res = await createClientWithContract(attachTo ? { existingId: attachTo.id } : c.input, k.input)
      toast.success(attachTo ? `Vertrag bei ${attachTo.full_name} angelegt` : 'Kunde und Vertrag angelegt', {
        action: res.contractId
          ? { label: 'Öffnen', onClick: () => navigate(`/vertraege/${res.contractId}`) }
          : undefined,
      })
      onDone()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {fixedClient ? (
        <p className="rounded-xl bg-surface-2 px-3 py-2.5 text-sm">
          Für <strong>{fixedClient.full_name}</strong> ({CLIENT_TYPES[fixedClient.client_type].label})
        </p>
      ) : (
        <>
          <div className={attachTo ? 'pointer-events-none opacity-40' : undefined} aria-disabled={!!attachTo}>
            <ClientMainFields draft={client} set={(p) => setClient((d) => ({ ...d, ...p }))} errors={errors} autoFocus />
          </div>
          {duplicate && (
            <div className="flex flex-wrap items-start gap-3 rounded-xl border border-warn/40 bg-warn-bg px-3 py-2.5 text-sm text-warn">
              <UserCheck className="mt-0.5 size-4 shrink-0" />
              <div className="min-w-0 flex-1">
                {forceNew ? (
                  <>Es wird ein zweiter Kunde mit derselben Nummer angelegt.</>
                ) : (
                  <>
                    <strong>{duplicate.full_name}</strong> hat diese Nummer schon. Der Vertrag wird diesem Kunden
                    zugeordnet.
                  </>
                )}
              </div>
              <button type="button" className="font-medium underline" onClick={() => setForceNew((v) => !v)}>
                {forceNew ? 'Doch zuordnen' : 'Trotzdem neu anlegen'}
              </button>
            </div>
          )}
        </>
      )}

      <div className="space-y-2">
        <span className="text-[13px] font-medium text-muted">Sparte</span>
        <CategoryPicker value={contract.category} onChange={(category) => setContract((d) => ({ ...d, category }))} />
      </div>
      <div className="space-y-2">
        <span className="text-[13px] font-medium text-muted">Status</span>
        <StatusPicker value={contract.status} onChange={(status) => setContract((d) => ({ ...d, status }))} />
      </div>

      <div className="rounded-xl border border-line">
        <button
          type="button"
          aria-expanded={showDetails}
          onClick={() => setShowDetails((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium"
        >
          Weitere Angaben
          <span className="flex items-center gap-2 text-muted">
            <span className="font-normal">Anbieter, Beträge, Wiedervorlage …</span>
            <ChevronDown className={`size-4 transition-transform ${showDetails ? 'rotate-180' : ''}`} />
          </span>
        </button>
        {showDetails && (
          <div className="space-y-4 border-t border-line px-4 py-4">
            <ContractDetailFields
              draft={contract}
              set={(p) => setContract((d) => ({ ...d, ...p }))}
              errors={errors}
              providers={providers}
            />
            {!attachTo && (
              <ClientExtraFields draft={client} set={(p) => setClient((d) => ({ ...d, ...p }))} errors={errors} />
            )}
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button onClick={onDone}>Abbrechen</Button>
        <Button type="submit" variant="primary" loading={busy}>
          Speichern
        </Button>
      </div>
    </form>
  )
}

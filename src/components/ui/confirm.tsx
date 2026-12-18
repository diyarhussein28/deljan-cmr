import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Button } from './Button'
import { Modal } from './Modal'

interface ConfirmOptions {
  title: string
  text?: ReactNode
  confirmLabel: string
  danger?: boolean
}

const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<(v: boolean) => void>(() => {})

  const confirm = useCallback((o: ConfirmOptions) => {
    setOpts(o)
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
    })
  }, [])

  const finish = (v: boolean) => {
    resolver.current(v)
    setOpts(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={!!opts}
        onClose={() => finish(false)}
        title={opts?.title}
        size="sm"
        footer={
          <>
            <Button onClick={() => finish(false)}>Abbrechen</Button>
            <Button variant={opts?.danger ? 'danger' : 'primary'} onClick={() => finish(true)}>
              {opts?.confirmLabel}
            </Button>
          </>
        }
      >
        <div className="text-[15px] text-muted">{opts?.text}</div>
      </Modal>
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  return useContext(ConfirmContext)
}

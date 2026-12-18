import type { ReactNode } from 'react'
import { Logo } from '../components/Logo'

export function AuthShell({ title, text, children }: { title: string; text?: ReactNode; children: ReactNode }) {
  return (
    <main className="safe-top flex min-h-dvh items-start justify-center px-4 py-10 sm:items-center">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-7">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {text && <p className="mt-1.5 text-sm text-muted">{text}</p>}
          <div className="mt-5">{children}</div>
        </section>
        <p className="mt-6 text-center text-[12px] text-muted">
          Daten gespeichert in Frankfurt (EU) · verschlüsselt übertragen
        </p>
      </div>
    </main>
  )
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-xl bg-open-bg px-3 py-2.5 text-sm text-open">
      {message}
    </p>
  )
}

export function LogoMark({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden>
      <rect width="512" height="512" rx="112" fill="#14213D" />
      <rect x="130" y="106" width="74" height="300" rx="14" fill="#E0A100" />
      <rect x="219" y="106" width="74" height="300" rx="14" fill="#2F6FED" />
      <rect x="308" y="106" width="74" height="300" rx="14" fill="#F3F5F8" />
      <circle cx="167" cy="350" r="15" fill="#14213D" />
      <circle cx="256" cy="350" r="15" fill="#14213D" />
      <circle cx="345" cy="350" r="15" fill="#14213D" />
    </svg>
  )
}

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      <div className="leading-tight">
        <div className="text-[17px] font-bold tracking-tight">Deljan CRM</div>
        <div className="text-[12px] text-muted">Kunden &amp; Verträge</div>
      </div>
    </div>
  )
}

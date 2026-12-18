import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '../../lib/cn'
import { Spinner } from './Spinner'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  primary: 'bg-ink text-ink-contrast hover:opacity-90 shadow-sm',
  secondary: 'bg-surface text-text border border-line-strong hover:bg-surface-2',
  ghost: 'text-text hover:bg-surface-2',
  danger: 'bg-surface text-open border border-line-strong hover:bg-open-bg',
  success: 'bg-closed text-white hover:opacity-90 shadow-sm dark:text-[#0d1422]',
}
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-[15px] gap-2 rounded-xl',
  lg: 'h-12 px-5 text-base gap-2 rounded-xl',
}

export function buttonClass(variant: Variant = 'secondary', size: Size = 'md', extra?: string) {
  return cn(
    'inline-flex items-center justify-center font-medium whitespace-nowrap transition-colors select-none',
    'disabled:opacity-50 disabled:pointer-events-none',
    variants[variant],
    sizes[size],
    extra,
  )
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  icon?: ReactNode
  loading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, loading, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={buttonClass(variant, size, className)}
      {...rest}
    >
      {loading ? <Spinner className="size-4" /> : icon}
      {children}
    </button>
  )
})

export function ButtonLink({
  variant = 'secondary',
  size = 'md',
  icon,
  className,
  children,
  ...rest
}: LinkProps & { variant?: Variant; size?: Size; icon?: ReactNode }) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  tone?: 'default' | 'call' | 'whatsapp'
}

const tones = {
  default: 'text-muted hover:text-text hover:bg-surface-2',
  call: 'text-accent hover:bg-surface-2',
  whatsapp: 'text-[#128C4A] dark:text-[#4fd18b] hover:bg-surface-2',
}

export function IconButton({ label, tone = 'default', className, children, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn('inline-flex size-9 items-center justify-center rounded-lg transition-colors', tones[tone], className)}
      {...rest}
    >
      {children}
    </button>
  )
}

/** Anchor styled as an icon button (tel:, wa.me, mailto:). */
export function IconLink({
  label,
  tone = 'default',
  className,
  children,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { label: string; tone?: 'default' | 'call' | 'whatsapp' }) {
  return (
    <a
      aria-label={label}
      title={label}
      className={cn('inline-flex size-9 items-center justify-center rounded-lg transition-colors', tones[tone], className)}
      onClick={(e) => e.stopPropagation()}
      {...rest}
    >
      {children}
    </a>
  )
}

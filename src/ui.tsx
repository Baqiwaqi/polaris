import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import {
  UsersRound,
  FileText,
  ReceiptText,
  Package,
  ContactRound,
  CreditCard,
  Bell,
  Mail,
  ListChecks,
  FolderClosed,
  Building2,
  CalendarDays,
  ChartNoAxesCombined,
  Settings2,
  ShieldCheck,
  Cloud,
  Tag,
  Globe,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { SymbolName } from './model.ts'

const symbols: Record<SymbolName, [LucideIcon, string, string]> = {
  quote: [FileText, 'blue', 'Document'],
  people: [UsersRound, 'cyan', 'Mensen'],
  receipt: [ReceiptText, 'green', 'Factuur'],
  box: [Package, 'sand', 'Product'],
  contact: [ContactRound, 'cyan', 'Contact'],
  payment: [CreditCard, 'green', 'Betaling'],
  bell: [Bell, 'orange', 'Melding'],
  mail: [Mail, 'rose', 'E-mail'],
  task: [ListChecks, 'indigo', 'Taken'],
  folder: [FolderClosed, 'sand', 'Map'],
  building: [Building2, 'cyan', 'Bedrijf'],
  calendar: [CalendarDays, 'rose', 'Agenda'],
  chart: [ChartNoAxesCombined, 'green', 'Rapport'],
  gear: [Settings2, 'indigo', 'Instellingen'],
  shield: [ShieldCheck, 'blue', 'Beveiliging'],
  cloud: [Cloud, 'cyan', 'Cloud'],
  tag: [Tag, 'orange', 'Label'],
  globe: [Globe, 'green', 'Website'],
}
export const symbolTitle = (name: SymbolName) => symbols[name][2]
export function Glyph({
  name,
  size = 40,
  selected = false,
}: {
  name: SymbolName
  size?: number
  selected?: boolean
}) {
  const [Icon, color] = symbols[name]
  return (
    <span
      className={'glyph ' + (selected ? 'chosen' : color)}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.265) }}
    >
      <Icon size={Math.round(size * 0.56)} strokeWidth={1.85} />
    </span>
  )
}
export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 25V10a3 3 0 0 1 3-3h14M11 25 25 11M29 12v13a4 4 0 0 1-4 4H12" />
      </g>
      <g fill="currentColor">
        <rect x="1" y="23" width="12" height="12" rx="4" />
        <rect x="23" y="1" width="12" height="12" rx="4" />
        <circle cx="7" cy="7" r="5" />
        <circle cx="29" cy="29" r="5" />
      </g>
    </svg>
  )
}
export function IconButton({
  label,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      className={'icon-button ' + className}
      title={label}
      aria-label={label}
      {...props}
    />
  )
}
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    ;(d.querySelector('[data-focus]') as HTMLElement)?.focus()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-content">
        <div className="modal-heading">
          <h2>{title}</h2>
          <IconButton label="Sluiten" onClick={close}>
            <X />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Footer({
  cancel,
  submit,
  danger = false,
  extra,
}: {
  cancel: () => void
  submit: string
  danger?: boolean
  extra?: ReactNode
}) {
  return (
    <div className="form-end">
      {extra}
      <span className="spacer" />
      <button type="button" className="btn quiet" onClick={cancel}>
        Annuleren
      </button>
      <button type="submit" className={'btn primary' + (danger ? ' destructive' : '')}>
        {submit}
      </button>
    </div>
  )
}

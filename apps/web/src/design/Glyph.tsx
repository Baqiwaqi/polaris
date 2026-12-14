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
  type LucideIcon,
} from 'lucide-react'
import type { SymbolName } from '#design/project.ts'

const symbols: Record<SymbolName, [LucideIcon, string, string]> = {
  quote: [FileText, 'blue', 'Document'],
  people: [UsersRound, 'cyan', 'People'],
  receipt: [ReceiptText, 'green', 'Invoice'],
  box: [Package, 'sand', 'Product'],
  contact: [ContactRound, 'cyan', 'Contact'],
  payment: [CreditCard, 'green', 'Payment'],
  bell: [Bell, 'orange', 'Notification'],
  mail: [Mail, 'rose', 'Email'],
  task: [ListChecks, 'indigo', 'Tasks'],
  folder: [FolderClosed, 'sand', 'Folder'],
  building: [Building2, 'cyan', 'Company'],
  calendar: [CalendarDays, 'rose', 'Calendar'],
  chart: [ChartNoAxesCombined, 'green', 'Report'],
  gear: [Settings2, 'indigo', 'Settings'],
  shield: [ShieldCheck, 'blue', 'Security'],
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

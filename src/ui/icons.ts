import {
  CodeXml, Headset, Landmark, Scale, ClipboardList, Megaphone, ShoppingCart, Truck, Factory, HardHat,
  HeartPulse, GraduationCap, UtensilsCrossed, Wheat, Building2, Sprout, Briefcase, Globe, Banknote,
  type LucideIcon,
} from 'lucide-react'
import type { SectorId } from '../model/sectors'

// REQ: VIS-1
export const SECTOR_ICON: Record<SectorId, LucideIcon> = {
  sw: CodeXml, bpo: Headset, fin: Banknote, prof: Scale, admin: ClipboardList, media: Megaphone,
  retail: ShoppingCart, trans: Truck, manuf: Factory, constr: HardHat, health: HeartPulse,
  edu: GraduationCap, hosp: UtensilsCrossed, agri: Wheat, public: Building2,
}

export const GROUP_ICON: Record<string, LucideIcon> = {
  economy: Globe, agri: Sprout, industry: Factory, services: Briefcase,
  'Business & digital': Briefcase, Finance: Landmark, 'Trade, transport & hospitality': ShoppingCart, 'Public & social': Building2,
}

// REQ: VIS-5 one colour per sector group (CSS variables in index.css)
export const GROUP_COLOR: Record<string, string> = {
  'Business & digital': 'var(--c-digital)', Finance: 'var(--c-finance)',
  'Trade, transport & hospitality': 'var(--c-trade)', 'Public & social': 'var(--c-public)',
  services: 'var(--c-digital)', Industry: 'var(--c-industry)', industry: 'var(--c-industry)',
  Agriculture: 'var(--c-agri)', agri: 'var(--c-agri)',
}
// REQ: VIS-5 colours cycled over headline numbers and cause-and-effect boxes
export const CYCLE = ['var(--c-digital)', 'var(--c-trade)', 'var(--c-finance)', 'var(--c-public)', 'var(--c-industry)', 'var(--c-agri)']

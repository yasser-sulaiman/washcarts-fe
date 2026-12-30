import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  CalendarCheck,
  FileCheck,
  Home,
  Inbox,
  LayoutGrid,
  MessageSquare,
  Plus,
  Radar,
  ScrollText,
  Settings,
  SlidersHorizontal,
  TrendingUp,
  User,
  Users,
  Wallet,
} from 'lucide-react'
import type { ComponentType } from 'react'
import { pilotOnly, type PhaseSource } from '@/config/phases'

export type NavIcon = ComponentType<{ size?: number | string }>

/* [route key, label, icon, kind?] — kind 'fab' marks the raised Book button, 'p2' the Phase 2 pages */
export type NavItem = [id: string, label: string, icon: NavIcon, kind?: string]

export const NAV: Record<string, NavItem[]> = {
  customer: [
    ['home', 'Home', Home],
    ['washes', 'Washes', CalendarCheck],
    ['book', 'Book', Plus, 'fab'],
    ['account', 'Profile', User],
  ],
  /* signed out: the web top bar's menu (Sumeyra's proposal); it switches to the customer or washer menu after sign in */
  guest: [
    ['home', 'Home', Home],
    ['book', 'Book', Plus, 'fab'],
    ['app-settings', 'Settings', Settings],
    ['signin', 'Sign in', User],
  ],
  washer: [
    ['w-jobs', 'Jobs', Briefcase],
    ['w-profile', 'Profile', User],
  ],
  team: [
    ['t-requests', 'Requests', Inbox],
    ['t-washers', 'Washers', Users],
    ['t-home', 'Today', LayoutGrid],
    ['t-dispatch', 'Dispatch', Radar],
    ['t-messages', 'Messages', MessageSquare],
    ['t-payouts', 'Payouts', Wallet],
    ['t-apps', 'Applications', FileCheck],
    ['t-issues', 'Issues', AlertTriangle],
    ['t-revenue', 'Revenue', TrendingUp, 'p2'],
    ['t-metrics', 'Numbers', BarChart3, 'p2'],
    ['t-log', 'Action log', ScrollText, 'p2'],
    ['t-sms', 'Text messages', MessageSquare],
    ['t-setup', 'Setup', SlidersHorizontal],
  ],
}

/* the team menu as this viewer sees it: Phase 2 pages go away with "Pilot only"; the Support role has no Setup (E-27.3) */
export const teamNav = (s: PhaseSource): NavItem[] =>
  NAV.team.filter(
    ([id, , , k]) =>
      !(k === 'p2' && pilotOnly(s)) &&
      !(id === 't-setup' && !pilotOnly(s) && s.flags && s.flags.teamRole === 'support'),
  )

/* every screen of the prototype, grouped by surface; the Prototype menu lists them. Entries ending in (Phase 2) or (Later) hide with "Pilot only" */
export const SITEMAP: Record<string, [string, string][]> = {
  Customer: [
    ['home', 'Home'],
    ['be-a-washer', 'Be a Washer (public page)'],
    ['book', 'Booking assistant (text and voice)'],
    ['signin', 'Sign in with a phone code'],
    ['washes', 'My washes'],
    ['wash-r1042', 'Wash status: finding a washer'],
    ['wash-r1038', 'Wash status: completed, photos, rating'],
    ['quote-r1043', 'Quote approval (detailing)'],
    ['waitlist', 'Out of area: waitlist'],
    ['account', 'Account, cars, places, payment'],
    ['help', 'Help and contact'],
    ['terms', 'Terms'],
    ['privacy', 'Privacy'],
    ['maintenance', 'Maintenance notice (Later)'],
  ],
  Washer: [
    ['w-apply', 'Apply to wash'],
    ['w-apply-biz', 'Apply as a business (Later)'],
    ['w-status', 'Application status'],
    ['w-offers', 'Offers'],
    ['w-jobs', 'My jobs'],
    ['w-job-r1042', 'Job in progress'],
    ['w-earnings', 'Earnings and payouts'],
    ['w-profile', 'Profile, kit level, areas'],
    ['w-guide', 'Wash guide'],
  ],
  Team: [
    ['t-home', 'Today: what needs a person now'],
    ['t-requests', 'Requests'],
    ['t-req-r1042', 'Request detail and assignment'],
    ['t-req-r1041', 'Request detail and quote'],
    ['t-dispatch', 'Dispatch board'],
    ['t-washers', 'Washers and shops'],
    ['t-apps', 'Applications'],
    ['t-messages', 'Messages'],
    ['t-payouts', 'Payouts'],
    ['t-issues', 'Issues and credits'],
    ['t-revenue', 'Revenue (Phase 2)'],
    ['t-metrics', 'Numbers (Phase 2)'],
    ['t-log', 'Action log (Phase 2)'],
    ['t-sms', 'Text messages: pilot list'],
    ['t-setup', 'Areas, prices and rules'],
    ['t-signin', 'Team sign-in'],
  ],
  System: [
    ['update-required', 'Update required (old app version)'],
    ['design', 'Colors, type and components'],
    ['nope', 'Not found'],
  ],
}

/* which surface a route belongs to, from its prototype route key */
export const roleOf = (r: string): 'customer' | 'washer' | 'team' | null =>
  r === 'be-a-washer'
    ? 'customer'
    : r.startsWith('w-')
      ? 'washer'
      : r.startsWith('t-')
        ? 'team'
        : r === 'design'
          ? null
          : 'customer'

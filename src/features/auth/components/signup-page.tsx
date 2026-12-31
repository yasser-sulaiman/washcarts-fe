import { useQueryClient } from '@tanstack/react-query'
import { ArrowUp, Pencil } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { BrandSteps, Btn } from '@/components/ui'
import { AREAS } from '@/config/pilot'
import { typePhone } from '@/lib/format'
import { extractApiErrorMessage } from '@/lib/axios'
import { go } from '@/lib/router'
import { cssVars } from '@/lib/style'
import { createBooking } from '@/features/booking/booking.api'
import type { BookingRes } from '@/features/booking/booking.types'
import { buildWindow, formatCents, sizeLabel } from '@/features/booking/booking.utils'
import { StripePaymentBox } from '@/features/payment/components/stripe-payment-box'
import { fetchServices } from '@/features/services/services.api'
import type { ServiceRes } from '@/features/services/services.types'
import { catalogPriceForSize } from '@/features/services/services.utils'
import { sendLoginCode, signup, startCodeSession } from '../auth.api'

type VehicleSize = 'sedan' | 'suv' | 'large_suv_or_truck'
type AccountAnswerStep =
  | 'name'
  | 'phone'
  | 'email'
  | 'line1'
  | 'city'
  | 'zip'
  | 'car'
  | 'size'
  | 'plate'
type BookingAnswerStep = 'services' | 'addons' | 'condition' | 'day' | 'window' | 'note'
type AnswerStep = AccountAnswerStep | BookingAnswerStep
type StepKey =
  | AccountAnswerStep
  | 'code'
  | 'continue'
  | 'services'
  | 'addons'
  | 'condition'
  | 'day'
  | 'window'
  | 'note'
  | 'confirm'
  | 'payment'
  | 'booked'
  | 'done'
type Phase = 'account' | 'booking'

interface Answers {
  name: string
  phone: string
  email: string
  line1: string
  city: string
  zip: string
  car: string
  size: VehicleSize
  plate: string
}

interface BookingAnswers {
  serviceIds: number[]
  addonIds: number[]
  condition: string
  date: string // YYYY-MM-DD
  window: string // "HH:MM-HH:MM" or "flexible"
  note: string
}

interface ChatMessage {
  id: number
  who: 'bot' | 'me'
  text: string
  step?: AnswerStep
  editable?: boolean
}

const ACCOUNT_STEPS: StepKey[] = [
  'name',
  'phone',
  'email',
  'line1',
  'city',
  'zip',
  'car',
  'size',
  'plate',
  'code',
]
const BOOKING_STEPS: StepKey[] = [
  'continue',
  'services',
  'addons',
  'condition',
  'day',
  'window',
  'note',
  'confirm',
  'payment',
]
const ACCOUNT_ANSWER_STEPS: AccountAnswerStep[] = [
  'name',
  'phone',
  'email',
  'line1',
  'city',
  'zip',
  'car',
  'size',
  'plate',
]
const BOOKING_ANSWER_STEPS: BookingAnswerStep[] = [
  'services',
  'addons',
  'condition',
  'day',
  'window',
  'note',
]

const QUESTIONS: Record<AccountAnswerStep, string> = {
  name: "What's your full name?",
  phone: "What's your mobile number?",
  email: "What's your email? We'll email you a code to confirm your account.",
  line1: 'Where is the car parked? Type the street address.',
  city: 'Which city is that in?',
  zip: "What's the ZIP code? (optional)",
  car: "What's your car? Make, model and color.",
  size: 'What type of vehicle is it?',
  plate: "What's the license plate? (optional)",
}

const BOOKING_QUESTIONS = {
  condition: 'How does your car look right now?',
  day: 'Which day works for you?',
  note: 'Any access note for the washer? (optional) e.g. gate code, parking spot.',
}

const PLACEHOLDERS: Record<StepKey, string> = {
  name: 'Jane Doe',
  phone: '(650) 555-0123',
  email: 'jane@example.com',
  line1: '250 University Ave',
  city: 'Palo Alto',
  zip: '94301',
  car: 'White Tesla Model Y',
  size: 'Sedan, SUV or Large',
  plate: '8ABC123',
  code: '123456',
  continue: '',
  services: '',
  addons: '',
  condition: '',
  day: '',
  window: '',
  note: 'Gate code, parking spot',
  confirm: '',
  payment: '',
  booked: '',
  done: '',
}

const SIZE_OPTIONS: [VehicleSize, string][] = [
  ['sedan', 'Sedan'],
  ['suv', 'SUV'],
  ['large_suv_or_truck', 'Large SUV or truck'],
]

const SIZE_LABEL: Record<VehicleSize, string> = {
  sedan: 'Sedan',
  suv: 'SUV',
  large_suv_or_truck: 'Large SUV or truck',
}

const CONDITION_OPTIONS = [
  'Light dust, just needs a refresh',
  'Everyday dirt inside and out',
  'Needs a deep clean',
]

const WINDOW_OPTIONS: [string, string][] = [
  ['08:00-10:00', '8–10 AM'],
  ['10:00-12:00', '10 AM–12 PM'],
  ['12:00-14:00', '12–2 PM'],
  ['14:00-16:00', '2–4 PM'],
  ['16:00-18:00', '4–6 PM'],
  ['flexible', 'Flexible (any time that day)'],
]

const PLATE_RE = /^[A-Z0-9]{2,8}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isAccountAnswerStep(step?: AnswerStep): step is AccountAnswerStep {
  return !!step && (ACCOUNT_ANSWER_STEPS as string[]).includes(step)
}

function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName.trim()
}

function parseVehicleSize(text: string): VehicleSize | null {
  const x = text.toLowerCase()
  if (x.includes('large') || x.includes('truck')) return 'large_suv_or_truck'
  if (x.includes('suv')) return 'suv'
  if (x.includes('sedan')) return 'sedan'
  return null
}

function cleanPhone(text: string): string {
  const d = text.replace(/\D/g, '')
  return d.length === 11 && d.startsWith('1') ? d.slice(1) : d
}

function cleanPlate(text: string): string {
  return text.toUpperCase().replace(/[\s-]/g, '')
}

function windowLabel(window: string): string {
  if (window === 'flexible') return 'Flexible (any time that day)'
  return WINDOW_OPTIONS.find(([v]) => v === window)?.[1] || window
}

function isoDay(offset: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** The furthest date the backend accepts: UTC today + 7 days (YYYY-MM-DD).
 * The backend compares the date part against its UTC "today", which can be one
 * day behind the local date at timezone boundaries. */
function maxBookableDate(): string {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + 7)
  return d.toISOString().slice(0, 10)
}

/** The earliest date the backend accepts: UTC today − 1 day (1-day slack). */
function minBookableDate(): string {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

function dayOptions(): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = []
  const max = maxBookableDate()
  for (let offset = 0; offset <= 7; offset++) {
    const value = isoDay(offset)
    if (value > max) continue
    let label: string
    if (offset === 0) label = 'Today'
    else if (offset === 1) label = 'Tomorrow'
    else {
      label = new Date(`${value}T12:00:00`).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      })
    }
    out.push({ value, label })
  }
  return out
}

function dayLabel(iso: string): string {
  if (!iso) return ''
  if (iso === isoDay(0)) return 'Today'
  if (iso === isoDay(1)) return 'Tomorrow'
  return new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function prefillFor(step: AccountAnswerStep, answers: Partial<Answers>): string {
  switch (step) {
    case 'phone':
      return answers.phone ? typePhone(answers.phone) : ''
    case 'size':
      return answers.size ? SIZE_LABEL[answers.size] : ''
    default:
      return (answers[step] as string | undefined) ?? ''
  }
}

/* Chat-style account setup + first booking (like the reference assistant).
 * Phase 1 (account): one question at a time — name, phone, email, address,
 * car, plate — creates the account (POST /v1/auth/signup), emails the login
 * code (POST /v1/auth/login/code) and confirms it in chat
 * (POST /v1/auth/login/code/confirm).
 * Phase 2 (booking): if the customer wants to continue in the same chat, the
 * vehicle and address from the account are reused and the chat asks for the
 * services, add-ons, car condition, day, time window and access note, then
 * creates the booking (POST /v1/booking) and takes the card (Stripe hold) in
 * the last step. Answers show in the summary and can be tapped to change. */
export function SignupPage() {
  const queryClient = useQueryClient()
  const [phase, setPhase] = useState<Phase>('account')
  const [answers, setAnswers] = useState<Partial<Answers>>({})
  const [booking, setBooking] = useState<BookingAnswers>({
    serviceIds: [],
    addonIds: [],
    condition: '',
    date: '',
    window: '',
    note: '',
  })
  const [catalog, setCatalog] = useState<ServiceRes[]>([])
  const [vehicleId, setVehicleId] = useState<number | null>(null)
  const [addressId, setAddressId] = useState<number | null>(null)
  const [createdBooking, setCreatedBooking] = useState<BookingRes | null>(null)
  const [dateError, setDateError] = useState(false)
  const [step, setStep] = useState<StepKey>('name')
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      who: 'bot',
      text: "Hi! I'm the WashCarts assistant. Let's create your account in about a minute.\n\nWhat's your full name?",
    },
  ])
  const [doneAction, setDoneAction] = useState<'book' | 'signin' | 'account'>('account')
  const idRef = useRef(2)
  const msgsRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const canEditAccount = phase === 'account' && step !== 'code' && step !== 'done' && !busy
  const canEditBooking =
    phase === 'booking' &&
    (step === 'confirm' || (BOOKING_ANSWER_STEPS as string[]).includes(step)) &&
    !busy

  useEffect(() => {
    const el = msgsRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, busy, step])

  useEffect(() => {
    if (step === 'done' || step === 'booked' || step === 'payment') return
    const t = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 60)
    return () => clearTimeout(t)
  }, [step])

  const push = (...msgs: Omit<ChatMessage, 'id'>[]) => {
    setMessages((prev) => [...prev, ...msgs.map((m) => ({ ...m, id: idRef.current++ }))])
  }

  const botSay = (text: string) => push({ who: 'bot', text })

  /* Go back to an earlier answer: drop that answer and everything after it
   * (messages and answers), then ask the question again. */
  const reopen = (target: AnswerStep) => {
    if (busy) return
    const accountTarget = isAccountAnswerStep(target)
    if (accountTarget && !canEditAccount) return
    if (!accountTarget && !canEditBooking) return
    const idx = messages.findIndex((m) => m.who === 'me' && m.step === target)
    if (idx < 0) return
    setMessages((prev) => prev.slice(0, idx))

    if (accountTarget) {
      const prefill = prefillFor(target, answers)
      const next = { ...answers }
      const pos = ACCOUNT_ANSWER_STEPS.indexOf(target)
      for (let i = pos; i < ACCOUNT_ANSWER_STEPS.length; i++) {
        delete next[ACCOUNT_ANSWER_STEPS[i]]
      }
      setAnswers(next)
      setInput(prefill)
    } else {
      setInput(target === 'note' ? booking.note : '')
      setBooking((b) => {
        const next = { ...b }
        const pos = BOOKING_ANSWER_STEPS.indexOf(target)
        for (let i = pos; i < BOOKING_ANSWER_STEPS.length; i++) {
          switch (BOOKING_ANSWER_STEPS[i]) {
            case 'services':
              next.serviceIds = []
              break
            case 'addons':
              next.addonIds = []
              break
            case 'condition':
              next.condition = ''
              break
            case 'day':
              next.date = ''
              break
            case 'window':
              next.window = ''
              break
            case 'note':
              next.note = ''
              break
          }
        }
        return next
      })
    }
    if (target === 'day') setDateError(false)
    setStep(target)
  }

  const vehicleSize: VehicleSize = answers.size ?? 'sedan'
  const serviceItems = catalog.filter((s) => s.kind === 'service')
  const addonItems = catalog.filter((s) => s.kind === 'addon')
  const selectedServices = serviceItems.filter((s) => booking.serviceIds.includes(s.id))
  const selectedAddons = addonItems.filter((s) => booking.addonIds.includes(s.id))
  const servicesTotalCents = selectedServices.reduce(
    (sum, s) => sum + catalogPriceForSize(s, vehicleSize),
    0,
  )
  const addonsTotalCents = selectedAddons.reduce(
    (sum, s) => sum + catalogPriceForSize(s, vehicleSize),
    0,
  )
  const totalCents = servicesTotalCents + addonsTotalCents

  const createAccount = async (a: Answers) => {
    setBusy(true)
    try {
      try {
        const created = await signup({
          signupWith: 'phone',
          name: a.name,
          phone: a.phone,
          email: a.email,
          address: {
            title: 'Home',
            line1: a.line1,
            city: a.city,
            zip: a.zip || undefined,
            permissionConfirmed: true,
          },
          vehicle: {
            description: a.car,
            size: a.size,
            plate: a.plate || undefined,
          },
        })
        if (created.vehicles?.[0]) setVehicleId(created.vehicles[0].id)
        if (created.addresses?.[0]) setAddressId(created.addresses[0].id)
      } catch (error) {
        botSay(
          `I couldn't create the account: ${extractApiErrorMessage(error) || 'please try again'}.\n\nTap an earlier answer to change it, or send the plate again to retry.`,
        )
        return
      }

      try {
        await sendLoginCode({ phone: a.phone })
      } catch (error) {
        botSay(
          `Your account is ready, but I couldn't send the login code: ${extractApiErrorMessage(error) || 'the email service is not configured'}. You can sign in from the sign-in page to get a new code.`,
        )
        setDoneAction('signin')
        setStep('done')
        return
      }

      botSay(
        `Thanks, ${firstName(a.name)}! Your account is ready.\n\nWe emailed a 6-digit code to ${a.email}. Type it here to finish signing in.`,
      )
      setStep('code')
      setInput('')
    } finally {
      setBusy(false)
    }
  }

  const handleAnswer = async (raw?: string) => {
    if (busy || step === 'done') return
    const text = (raw ?? input).trim()
    if (!text) return
    setInput('')

    switch (step) {
      case 'name': {
        if (text.length < 2) return botSay("That's too short — what's your full name?")
        if (text.length > 256) return botSay('That name is too long.')
        setAnswers((a) => ({ ...a, name: text }))
        push(
          { who: 'me', text, step: 'name', editable: true },
          { who: 'bot', text: QUESTIONS.phone },
        )
        setStep('phone')
        return
      }
      case 'phone': {
        const phone = cleanPhone(text)
        if (phone.length !== 10) {
          return botSay("That doesn't look like a 10-digit mobile number. Try again?")
        }
        setAnswers((a) => ({ ...a, phone }))
        push(
          { who: 'me', text: typePhone(phone), step: 'phone', editable: true },
          { who: 'bot', text: QUESTIONS.email },
        )
        setStep('email')
        return
      }
      case 'email': {
        const email = text.trim().toLowerCase()
        if (email.length > 256 || !EMAIL_RE.test(email)) {
          return botSay("That doesn't look like a valid email address. Try again?")
        }
        setAnswers((a) => ({ ...a, email }))
        push(
          { who: 'me', text: email, step: 'email', editable: true },
          { who: 'bot', text: QUESTIONS.line1 },
        )
        setStep('line1')
        return
      }
      case 'line1': {
        if (text.length < 3) return botSay('I need a street address to send your washer.')
        if (text.length > 256) return botSay('That address is too long.')
        setAnswers((a) => ({ ...a, line1: text }))
        push(
          { who: 'me', text, step: 'line1', editable: true },
          { who: 'bot', text: QUESTIONS.city },
        )
        setStep('city')
        return
      }
      case 'city': {
        if (text.length < 2) return botSay('Which city is the car in? e.g. Palo Alto')
        if (text.length > 128) return botSay('That city name is too long.')
        setAnswers((a) => ({ ...a, city: text }))
        push({ who: 'me', text, step: 'city', editable: true }, { who: 'bot', text: QUESTIONS.zip })
        setStep('zip')
        return
      }
      case 'zip': {
        const skip = text.toLowerCase() === 'skip'
        if (!skip && (text.length < 3 || text.length > 16)) {
          return botSay("That doesn't look like a ZIP code. Type it or tap Skip.")
        }
        const zip = skip ? '' : text
        setAnswers((a) => ({ ...a, zip }))
        push(
          { who: 'me', text: zip || 'Skip', step: 'zip', editable: true },
          { who: 'bot', text: QUESTIONS.car },
        )
        setStep('car')
        return
      }
      case 'car': {
        if (text.length < 2) return botSay('Tell me the make, model and color of your car.')
        if (text.length > 256) return botSay('That description is too long.')
        setAnswers((a) => ({ ...a, car: text }))
        push({ who: 'me', text, step: 'car', editable: true }, { who: 'bot', text: QUESTIONS.size })
        setStep('size')
        return
      }
      case 'size': {
        const size = parseVehicleSize(text)
        if (!size) return botSay('Please pick Sedan, SUV or Large SUV or truck.')
        setAnswers((a) => ({ ...a, size }))
        push(
          { who: 'me', text: SIZE_LABEL[size], step: 'size', editable: true },
          { who: 'bot', text: QUESTIONS.plate },
        )
        setStep('plate')
        return
      }
      case 'plate': {
        const skip = text.toLowerCase() === 'skip'
        const plate = skip ? '' : cleanPlate(text)
        if (!skip && !PLATE_RE.test(plate)) {
          return botSay('Check the plate: 2 to 8 letters and numbers. Or tap Skip.')
        }
        setAnswers((a) => ({ ...a, plate }))
        push({ who: 'me', text: plate || 'Skip', step: 'plate', editable: false })
        await createAccount({ ...(answers as Answers), plate })
        return
      }
      case 'code': {
        if (!/^\d{6}$/.test(text)) return botSay('Type the 6-digit code we emailed you.')
        push({ who: 'me', text })
        setBusy(true)
        try {
          const user = await startCodeSession({ phone: answers.phone as string }, text)
          if (user.vehicles?.[0]) setVehicleId(user.vehicles[0].id)
          if (user.addresses?.[0]) setAddressId(user.addresses[0].id)
          botSay(
            `You're all set, ${firstName(answers.name as string)}! Your account is ready.\n\nWant to book your first wash now?`,
          )
          setPhase('booking')
          setStep('continue')
          setInput('')
        } catch (error) {
          botSay(
            extractApiErrorMessage(error) ||
              'That code isn’t right. Try again, or tap “Email me a new code”.',
          )
        } finally {
          setBusy(false)
        }
        return
      }
      default:
        return
    }
  }

  const resendCode = async () => {
    if (busy || !answers.phone) return
    setBusy(true)
    try {
      await sendLoginCode({ phone: answers.phone })
      botSay(`A new code is on its way to ${answers.email}.`)
    } catch (error) {
      botSay(extractApiErrorMessage(error) || 'Could not send a new code.')
    } finally {
      setBusy(false)
    }
  }

  /* --- first booking in the same chat --- */

  const startBooking = async () => {
    if (busy) return
    push({ who: 'me', text: 'Book my first wash' })
    setBusy(true)
    try {
      const res = await fetchServices()
      setCatalog(res.items)
      if (!res.items.some((s) => s.kind === 'service')) {
        push({
          who: 'bot',
          text: 'There are no services available right now. Please try again later.',
        })
        return
      }
      push({
        who: 'bot',
        text: `Great! Pick the services you'd like (one or more). Prices are for your ${sizeLabel(vehicleSize)} and include the card fee.`,
      })
      setStep('services')
    } catch (error) {
      push({
        who: 'bot',
        text:
          extractApiErrorMessage(error) ||
          'I couldn’t load the services. Tap “Book my first wash” to try again.',
      })
    } finally {
      setBusy(false)
    }
  }

  const declineBooking = () => {
    if (busy) return
    push(
      { who: 'me', text: 'Not now' },
      {
        who: 'bot',
        text: 'No problem — your account is ready. You can book a wash any time from the book page.',
      },
    )
    setDoneAction('account')
    setPhase('account')
    setStep('done')
  }

  const toggleService = (id: number) =>
    setBooking((b) => ({
      ...b,
      serviceIds: b.serviceIds.includes(id)
        ? b.serviceIds.filter((x) => x !== id)
        : [...b.serviceIds, id],
    }))

  const submitServices = () => {
    if (busy || !booking.serviceIds.length) return
    const names = selectedServices.map((s) => s.name).join(' + ')
    push({
      who: 'me',
      text: `${names} · ${formatCents(servicesTotalCents)}`,
      step: 'services',
      editable: true,
    })
    if (addonItems.length) {
      push({ who: 'bot', text: 'Any add-ons? Pick any, or continue without one.' })
      setStep('addons')
    } else {
      push({ who: 'bot', text: BOOKING_QUESTIONS.condition })
      setStep('condition')
    }
  }

  const toggleAddon = (id: number) =>
    setBooking((b) => ({
      ...b,
      addonIds: b.addonIds.includes(id) ? b.addonIds.filter((x) => x !== id) : [...b.addonIds, id],
    }))

  const submitAddons = () => {
    if (busy) return
    const names = selectedAddons.map((s) => s.name).join(' + ')
    push({
      who: 'me',
      text: names ? `${names} · ${formatCents(addonsTotalCents)}` : 'No add-ons',
      step: 'addons',
      editable: true,
    })
    push({ who: 'bot', text: BOOKING_QUESTIONS.condition })
    setStep('condition')
  }

  const chooseCondition = (text: string) => {
    if (busy) return
    setBooking((b) => ({ ...b, condition: text }))
    push(
      { who: 'me', text, step: 'condition', editable: true },
      { who: 'bot', text: BOOKING_QUESTIONS.day },
    )
    setStep('day')
  }

  const chooseDay = (date: string) => {
    if (busy) return
    setDateError(false)
    setBooking((b) => ({ ...b, date }))
    push(
      { who: 'me', text: dayLabel(date), step: 'day', editable: true },
      { who: 'bot', text: `What time on ${dayLabel(date)}?` },
    )
    setStep('window')
  }

  const chooseWindow = (window: string) => {
    if (busy) return
    setBooking((b) => ({ ...b, window }))
    push(
      { who: 'me', text: windowLabel(window), step: 'window', editable: true },
      { who: 'bot', text: BOOKING_QUESTIONS.note },
    )
    setStep('note')
  }

  const summaryText = (b: BookingAnswers): string => {
    const svcs = catalog.filter((s) => s.kind === 'service' && b.serviceIds.includes(s.id))
    const adds = catalog.filter((s) => s.kind === 'addon' && b.addonIds.includes(s.id))
    const lines = [
      ...svcs.map((s) => `• ${s.name} — ${formatCents(catalogPriceForSize(s, vehicleSize))}`),
      ...adds.map(
        (s) => `• ${s.name} (add-on) — ${formatCents(catalogPriceForSize(s, vehicleSize))}`,
      ),
    ]
    const total = [...svcs, ...adds].reduce(
      (sum, s) => sum + catalogPriceForSize(s, vehicleSize),
      0,
    )
    const plate = answers.plate ? ` · ${answers.plate}` : ''
    const addr = [answers.line1, answers.city, answers.zip].filter(Boolean).join(', ')
    return `Here's your booking:\n\n${lines.join('\n')}\n\nTotal: ${formatCents(total)}\n${dayLabel(b.date)}, ${windowLabel(b.window)}\n${answers.car ?? ''} (${sizeLabel(vehicleSize)})${plate}\n${addr}\n\nTap Confirm booking to hold ${formatCents(total)} on your card.`
  }

  const submitNote = (raw?: string) => {
    if (busy) return
    const text = (raw ?? input).trim()
    const note = text.toLowerCase() === 'skip' ? '' : text
    const next = { ...booking, note }
    setBooking(next)
    setInput('')
    push(
      { who: 'me', text: note || 'Skip', step: 'note', editable: true },
      { who: 'bot', text: summaryText(next) },
    )
    setStep('confirm')
  }

  const confirmBooking = async () => {
    if (busy) return
    if (!vehicleId || !addressId) {
      botSay(
        "I don't have your car or address on file yet. Please book from the book page or try signing in again.",
      )
      return
    }
    if (!booking.serviceIds.length || !booking.condition || !booking.date || !booking.window) {
      botSay('Some booking details are missing — tap an answer above to fix it.')
      return
    }
    if (booking.date > maxBookableDate()) {
      setDateError(true)
      botSay(
        'That day is more than 7 days ahead, so it can’t be booked. Tap “Change date” to pick another day.',
      )
      return
    }
    if (booking.date < minBookableDate()) {
      setDateError(true)
      botSay(
        'That day is in the past, so it can’t be booked. Tap “Change date” to pick another day.',
      )
      return
    }
    let windowStart: string | undefined
    let windowEnd: string | undefined
    const flexible = booking.window === 'flexible'
    if (!flexible) {
      const win = buildWindow(booking.date, booking.window)
      if (!win) {
        botSay('That time window looks off. Tap your time above to pick another.')
        return
      }
      windowStart = win.windowStart
      windowEnd = win.windowEnd
    }
    setBusy(true)
    try {
      const res = await createBooking({
        vehicleId,
        addressId,
        serviceIds: booking.serviceIds,
        addonIds: booking.addonIds.length ? booking.addonIds : undefined,
        condition: booking.condition,
        scheduledDate: booking.date,
        windowStart,
        windowEnd,
        flexible,
        note: booking.note || undefined,
      })
      push({ who: 'me', text: `Confirm booking · ${formatCents(res.priceCents)}` })
      setCreatedBooking(res)
      await queryClient.invalidateQueries({ queryKey: ['bookings'] })
      if (res.payment?.clientSecret) {
        botSay(
          `Your booking is saved. Add your card below to hold ${formatCents(res.payment.amount)} — you're charged only after the wash is done.`,
        )
        setStep('payment')
      } else {
        botSay(
          `Your booking is saved! Reference #${res.id}. You will be matched with a washer shortly.`,
        )
        setStep('booked')
      }
    } catch (error) {
      const msg = extractApiErrorMessage(error) || ''
      if (/scheduleddate|7 days ahead|in the past/i.test(msg)) {
        setDateError(true)
        botSay(`That day can’t be booked: ${msg}. Tap “Change date” to pick another day.`)
      } else {
        botSay(msg || 'Could not create the booking. Tap Confirm booking to try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  const onPaid = () => {
    void queryClient.invalidateQueries({ queryKey: ['bookings'] })
    botSay('Payment authorized. Your wash is booked! You will be matched with a washer shortly.')
    setStep('booked')
  }

  const onPayLater = () => {
    void queryClient.invalidateQueries({ queryKey: ['bookings'] })
    botSay(
      'Your wash is booked! You will be matched with a washer shortly — you can add your card from the wash page before the wash.',
    )
    setStep('booked')
  }

  const submitText = () => {
    if (busy) return
    if (step === 'note') {
      if (!input.trim()) return
      submitNote(input)
      return
    }
    if (step === 'code' || (ACCOUNT_ANSWER_STEPS as string[]).includes(step)) {
      void handleAnswer(input)
    }
  }

  const submitForm = (e: FormEvent) => {
    e.preventDefault()
    submitText()
  }

  const onInputChange = (v: string) => {
    if (step === 'phone') setInput(typePhone(v))
    else if (step === 'code') setInput(v.replace(/\D/g, '').slice(0, 6))
    else setInput(v)
  }

  const showBookingProgress = phase === 'booking' && step !== 'done'
  const progressTotal = showBookingProgress ? BOOKING_STEPS.length : ACCOUNT_STEPS.length
  const progressAt = showBookingProgress
    ? step === 'booked'
      ? BOOKING_STEPS.length
      : Math.max(0, BOOKING_STEPS.indexOf(step))
    : step === 'done'
      ? ACCOUNT_STEPS.length
      : Math.max(0, ACCOUNT_STEPS.indexOf(step))
  const progressDone = showBookingProgress ? step === 'booked' : step === 'done'
  const headerTitle =
    phase === 'booking' && step !== 'done' ? 'Book your first wash' : 'Create your account'

  const progressPick = showBookingProgress
    ? canEditBooking
      ? (i: number) => {
          const target = BOOKING_STEPS[i]
          if (
            target &&
            (BOOKING_ANSWER_STEPS as string[]).includes(target) &&
            bookingHasAnswer(target as BookingAnswerStep)
          ) {
            reopen(target as BookingAnswerStep)
          }
        }
      : undefined
    : canEditAccount
      ? (i: number) => {
          const target = ACCOUNT_STEPS[i]
          if (
            target &&
            (ACCOUNT_ANSWER_STEPS as string[]).includes(target) &&
            answers[target as AccountAnswerStep] !== undefined
          ) {
            reopen(target as AccountAnswerStep)
          }
        }
      : undefined

  function bookingHasAnswer(target: BookingAnswerStep): boolean {
    switch (target) {
      case 'services':
        return booking.serviceIds.length > 0
      case 'addons':
        return beforeMe('addons') || booking.addonIds.length > 0
      case 'condition':
        return !!booking.condition
      case 'day':
        return !!booking.date
      case 'window':
        return !!booking.window
      case 'note':
        return beforeMe('note')
    }
  }

  function beforeMe(target: BookingAnswerStep): boolean {
    return messages.some((m) => m.who === 'me' && m.step === target)
  }

  const canEditMsg = (m: ChatMessage) => {
    if (!m.step) return false
    if (isAccountAnswerStep(m.step)) return canEditAccount
    return canEditBooking
  }

  // Tray chips / actions for the current question.
  let tray: React.ReactNode = null
  if (step === 'city') {
    tray = (
      <div className="tray">
        <span className="eyebrow">Cities</span>
        <div className="tray-chips wrap2">
          {AREAS.map((city) => (
            <button
              key={city}
              type="button"
              className={'chip' + (input.trim().toLowerCase() === city.toLowerCase() ? ' on' : '')}
              onClick={() => void handleAnswer(city)}
            >
              {city}
            </button>
          ))}
        </div>
      </div>
    )
  } else if (step === 'size') {
    tray = (
      <div className="tray">
        <span className="eyebrow">Vehicle type</span>
        <div className="tray-chips wrap2">
          {SIZE_OPTIONS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={
                'chip' + (parseVehicleSize(input) === value || answers.size === value ? ' on' : '')
              }
              onClick={() => void handleAnswer(label)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    )
  } else if (step === 'zip' || step === 'plate') {
    tray = (
      <div className="tray">
        <div className="tray-chips wrap2">
          <button type="button" className="chip" onClick={() => void handleAnswer('skip')}>
            Skip
          </button>
        </div>
      </div>
    )
  } else if (step === 'code') {
    tray = (
      <div className="tray">
        <div className="tray-chips wrap2">
          <button type="button" className="chip" disabled={busy} onClick={() => void resendCode()}>
            Email me a new code
          </button>
        </div>
      </div>
    )
  } else if (step === 'continue') {
    tray = (
      <div className="tray">
        <div className="tray-chips wrap2">
          <button
            type="button"
            className="chip"
            disabled={busy}
            onClick={() => void startBooking()}
          >
            Book my first wash
          </button>
          <button type="button" className="chip" disabled={busy} onClick={declineBooking}>
            Not now
          </button>
        </div>
      </div>
    )
  } else if (step === 'services') {
    tray = (
      <div className="tray">
        <span className="eyebrow">Services</span>
        <div className="tray-list">
          {serviceItems.map((svc) => {
            const on = booking.serviceIds.includes(svc.id)
            return (
              <button
                key={svc.id}
                type="button"
                role="checkbox"
                aria-checked={on}
                className={'chip two' + (on ? ' on' : '')}
                onClick={() => toggleService(svc.id)}
              >
                <span className="grow">
                  {on ? '✓ ' : ''}
                  {svc.name}
                  {svc.description && <small>{svc.description}</small>}
                </span>
                <b>{formatCents(catalogPriceForSize(svc, vehicleSize))}</b>
              </button>
            )
          })}
          {serviceItems.length === 0 && (
            <span className="muted small">No services are available right now.</span>
          )}
        </div>
        <button
          type="button"
          className="btn block"
          disabled={!booking.serviceIds.length || busy}
          onClick={submitServices}
        >
          Continue
          {booking.serviceIds.length ? ` · ${formatCents(servicesTotalCents)}` : ''}
        </button>
      </div>
    )
  } else if (step === 'addons') {
    tray = (
      <div className="tray">
        <span className="eyebrow">Add-ons</span>
        <div className="tray-list">
          {addonItems.map((ad) => {
            const on = booking.addonIds.includes(ad.id)
            return (
              <button
                key={ad.id}
                type="button"
                role="checkbox"
                aria-checked={on}
                className={'chip two' + (on ? ' on' : '')}
                onClick={() => toggleAddon(ad.id)}
              >
                <span className="grow">
                  {on ? '✓ ' : ''}
                  {ad.name}
                  {ad.description && <small>{ad.description}</small>}
                </span>
                <b>{formatCents(catalogPriceForSize(ad, vehicleSize))}</b>
              </button>
            )
          })}
        </div>
        <button type="button" className="btn block" disabled={busy} onClick={submitAddons}>
          Continue
          {booking.addonIds.length ? ` · ${formatCents(addonsTotalCents)}` : ''}
        </button>
      </div>
    )
  } else if (step === 'condition') {
    tray = (
      <div className="tray">
        <div className="tray-chips wrap2">
          {CONDITION_OPTIONS.map((c) => (
            <button
              key={c}
              type="button"
              className={'chip' + (booking.condition === c ? ' on' : '')}
              onClick={() => chooseCondition(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
    )
  } else if (step === 'day') {
    tray = (
      <div className="tray">
        <span className="eyebrow">Day</span>
        <div className="tray-chips wrap2">
          {dayOptions().map((d) => (
            <button
              key={d.value}
              type="button"
              className={'chip' + (booking.date === d.value ? ' on' : '')}
              onClick={() => chooseDay(d.value)}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>
    )
  } else if (step === 'window') {
    tray = (
      <div className="tray">
        <span className="eyebrow">Time</span>
        <div className="tray-chips wrap2">
          {WINDOW_OPTIONS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={'chip' + (booking.window === value ? ' on' : '')}
              onClick={() => chooseWindow(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    )
  } else if (step === 'note') {
    tray = (
      <div className="tray">
        <div className="tray-chips wrap2">
          <button type="button" className="chip" disabled={busy} onClick={() => submitNote('skip')}>
            Skip
          </button>
        </div>
      </div>
    )
  } else if (step === 'confirm') {
    tray = (
      <div className="tray">
        {dateError ? (
          <button
            type="button"
            className="btn cta block"
            disabled={busy}
            onClick={() => {
              setDateError(false)
              reopen('day')
            }}
          >
            Change date
          </button>
        ) : (
          <button
            type="button"
            className="btn cta block"
            disabled={busy}
            onClick={() => void confirmBooking()}
          >
            Confirm booking · {formatCents(totalCents)}
          </button>
        )}
      </div>
    )
  }

  const inputProps: React.InputHTMLAttributes<HTMLInputElement> =
    step === 'phone'
      ? { type: 'tel', inputMode: 'tel', autoComplete: 'tel' }
      : step === 'email'
        ? { type: 'email', inputMode: 'email', autoComplete: 'email' }
        : step === 'code'
          ? { inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 6 }
          : step === 'zip'
            ? { inputMode: 'numeric', autoComplete: 'postal-code' }
            : step === 'name'
              ? { autoComplete: 'name' }
              : step === 'line1'
                ? { autoComplete: 'street-address' }
                : {}

  const showComposer =
    (ACCOUNT_ANSWER_STEPS as string[]).includes(step) || step === 'code' || step === 'note'

  type SummaryRow = {
    label: string
    value: string
    step: AnswerStep
    editable: boolean
  }
  const summaryRows: SummaryRow[] = []
  if (answers.name)
    summaryRows.push({ label: 'Name', value: answers.name, step: 'name', editable: canEditAccount })
  if (answers.phone)
    summaryRows.push({
      label: 'Mobile',
      value: typePhone(answers.phone),
      step: 'phone',
      editable: canEditAccount,
    })
  if (answers.email)
    summaryRows.push({
      label: 'Email',
      value: answers.email,
      step: 'email',
      editable: canEditAccount,
    })
  if (answers.line1)
    summaryRows.push({
      label: 'Address',
      value: `${answers.line1}${answers.city ? `, ${answers.city}` : ''}${answers.zip ? ` ${answers.zip}` : ''}`,
      step: 'line1',
      editable: canEditAccount,
    })
  if (answers.car)
    summaryRows.push({
      label: 'Car',
      value: `${answers.car}${answers.size ? ` · ${SIZE_LABEL[answers.size]}` : ''}${answers.plate ? ` · ${answers.plate}` : ''}`,
      step: 'car',
      editable: canEditAccount,
    })
  if (phase === 'booking') {
    if (selectedServices.length)
      summaryRows.push({
        label: 'Services',
        value: selectedServices
          .map((s) => `${s.name} (${formatCents(catalogPriceForSize(s, vehicleSize))})`)
          .join(', '),
        step: 'services',
        editable: canEditBooking,
      })
    if (selectedAddons.length)
      summaryRows.push({
        label: 'Add-ons',
        value: selectedAddons
          .map((s) => `${s.name} (${formatCents(catalogPriceForSize(s, vehicleSize))})`)
          .join(', '),
        step: 'addons',
        editable: canEditBooking,
      })
    if (booking.condition)
      summaryRows.push({
        label: 'Condition',
        value: booking.condition,
        step: 'condition',
        editable: canEditBooking,
      })
    if (booking.date)
      summaryRows.push({
        label: 'Day',
        value: dayLabel(booking.date),
        step: 'day',
        editable: canEditBooking,
      })
    if (booking.window)
      summaryRows.push({
        label: 'Time',
        value: windowLabel(booking.window),
        step: 'window',
        editable: canEditBooking,
      })
    if (booking.note)
      summaryRows.push({
        label: 'Note',
        value: booking.note,
        step: 'note',
        editable: canEditBooking,
      })
  }

  return (
    <div className="chat emb">
      <header className="topbar" style={{ position: 'static' }}>
        <div>
          <div className="grow">
            <b style={{ display: 'block', lineHeight: 1.1, whiteSpace: 'nowrap' }}>{headerTitle}</b>
            <span className="muted xs" style={{ whiteSpace: 'nowrap' }}>
              WashCarts assistant
            </span>
          </div>
          <button type="button" className="btn sm ghost" onClick={() => go('signin')}>
            Sign in
          </button>
        </div>
        <div className="steprow">
          <BrandSteps
            total={progressTotal}
            at={progressAt}
            done={progressDone}
            className="top"
            onPick={progressPick}
          />
        </div>
      </header>

      <div className="chat-body">
        <div className="chat-col">
          <div className="msgs" ref={msgsRef} aria-live="polite">
            <div className="msgs-in">
              {messages.map((m) =>
                m.who === 'bot' ? (
                  <div key={m.id} className="b bot">
                    {m.text}
                  </div>
                ) : m.editable && canEditMsg(m) && m.step ? (
                  <button
                    key={m.id}
                    type="button"
                    className="b me tap"
                    onClick={() => m.step && reopen(m.step)}
                    aria-label={`Your answer: ${m.text}. Change it`}
                  >
                    {m.text}
                    <Pencil size={13} style={{ marginLeft: 8 }} className="pen" />
                  </button>
                ) : (
                  <div key={m.id} className="b me">
                    {m.text}
                  </div>
                ),
              )}
              {busy && (
                <div className="typing" aria-label="Assistant is typing">
                  <i />
                  <i />
                  <i />
                </div>
              )}
            </div>
          </div>

          <div className="dock">
            <div className="dock-in">
              {step === 'payment' && createdBooking?.payment?.clientSecret ? (
                <StripePaymentBox
                  bookingId={createdBooking.id}
                  clientSecret={createdBooking.payment.clientSecret}
                  amountCents={createdBooking.payment.amount}
                  submitLabel={`Hold ${formatCents(createdBooking.payment.amount)} and confirm`}
                  onConfirmed={onPaid}
                  onSkip={onPayLater}
                  skipLabel="Pay later from the wash page"
                />
              ) : step === 'booked' ? (
                <div className="stack" style={cssVars({ '--g': '8px' })}>
                  <Btn
                    kind="cta block"
                    onClick={() => createdBooking && go(`wash-${createdBooking.id}`)}
                  >
                    See this wash
                  </Btn>
                  <Btn kind="line block" to="washes">
                    My washes
                  </Btn>
                </div>
              ) : step === 'done' ? (
                <div className="stack" style={cssVars({ '--g': '8px' })}>
                  {doneAction === 'signin' ? (
                    <Btn kind="cta block" onClick={() => go('signin')}>
                      Go to sign in
                    </Btn>
                  ) : (
                    <>
                      <Btn kind="cta block" onClick={() => go('account')}>
                        Go to my profile
                      </Btn>
                      <Btn kind="line block" to="book">
                        Book a wash
                      </Btn>
                    </>
                  )}
                  <Btn kind="ghost block" to="home">
                    Back to home
                  </Btn>
                </div>
              ) : (
                <>
                  {tray}
                  {showComposer && (
                    <form className="composer" noValidate autoComplete="on" onSubmit={submitForm}>
                      <input
                        id="composer"
                        ref={inputRef}
                        className="cin"
                        value={input}
                        disabled={busy}
                        placeholder={PLACEHOLDERS[step]}
                        enterKeyHint="send"
                        aria-label={step === 'code' ? '6-digit code' : 'Your answer'}
                        onChange={(e) => onInputChange(e.target.value)}
                        {...inputProps}
                      />
                      <button
                        type="submit"
                        className="btn icon send"
                        aria-label="Send"
                        disabled={busy || !input.trim()}
                      >
                        <ArrowUp size={20} />
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <aside className="summary" aria-label="Your account">
          <h2 className="h2">{phase === 'booking' ? 'Your booking' : 'Your account'}</h2>
          <p className="muted small" style={{ marginBottom: 14 }}>
            Fills in as you answer. Tap a line to change it.
          </p>
          <div className="stack" style={cssVars({ '--g': '10px' })}>
            <BrandSteps total={progressTotal} at={progressAt} done={progressDone} />
            {summaryRows.length ? (
              <div className="card sumrows">
                {summaryRows.map((row) =>
                  row.editable ? (
                    <button
                      key={row.label}
                      type="button"
                      className="sumrow"
                      onClick={() => reopen(row.step)}
                      aria-label={`Change ${row.label}: ${row.value}`}
                    >
                      <span className="muted">{row.label}</span>
                      <span>{row.value}</span>
                      <Pencil size={14} className="muted" />
                    </button>
                  ) : (
                    <div key={row.label} className="sumrow">
                      <span className="muted">{row.label}</span>
                      <span>{row.value}</span>
                      <span />
                    </div>
                  ),
                )}
              </div>
            ) : (
              <p className="muted small">Nothing yet. Your answers show up here as you go.</p>
            )}
            {phase === 'booking' && totalCents > 0 && (
              <div className="card tint-mint row between">
                <span className="h3">Total</span>
                <span className="big">{formatCents(totalCents)}</span>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

import React, { useState } from 'react'
import { Badge, Btn, Sheet, Switch, Phase2, P2Tag } from '@/components/ui'
import { useStore } from '@/store/use-store'
import { pilotOnly } from '@/config/phases'
import { Page } from '@/components/layout/page'

/* Pilot SMS list, copied from "WashCarts_Pilot_SMS_List_EN_ES.md" (48 templates, 7 groups). Text is exact; keep the {{placeholders}}. */
export const SMS_GROUPS = [
  { n: 1, name: "Customer — routine SMS", rule: "Routine: no more than two per booking (confirmed and completed).", rows: [
    ["C_BOOKING_CONFIRMED", "WashCarts: Wash {{order_id}} is confirmed for {{date_time}}. Details: {{link}}", "WashCarts: Tu lavado {{order_id}} está confirmado para {{date_time}}. Detalles: {{link}}", "Appointment is actually confirmed"],
    ["C_WASH_COMPLETED", "WashCarts: Your wash {{order_id}} is complete. See photos and report any issue: {{link}}", "WashCarts: Terminó tu lavado {{order_id}}. Consulta fotos o reporta un problema: {{link}}", "Completion recorded; not customer waiver"],
  ] },
  { n: 2, name: "Customer — conditional SMS", rule: "Web pilot: no push. Reminders, on the way and arrived go by email and the wash page; text only when urgent.", rows: [
    ["C_ACCESS_NEEDED", "WashCarts: We need your help accessing the vehicle for {{order_id}}. Reply in the app: {{link}}", "WashCarts: Necesitamos acceso al vehículo para {{order_id}}. Responde en la app: {{link}}", "Washer requests access; no door/gate codes by SMS"],
    ["C_CANCELLED_PLATFORM", "WashCarts: We had to cancel wash {{order_id}}. We're sorry. View payment or rebooking options: {{link}}", "WashCarts: Tuvimos que cancelar tu lavado {{order_id}}. Lo sentimos. Consulta tus opciones: {{link}}", "Platform canceled; no service delivered if applicable; payment state separate"],
    ["C_CANCELLED_WEATHER", "WashCarts: Wash {{order_id}} was canceled due to unsafe conditions. See rebooking and payment options: {{link}}", "WashCarts: Cancelamos {{order_id}} por condiciones inseguras. Revisa tus opciones de reserva y pago: {{link}}", "Weather/safety cancellation confirmed"],
    ["C_CASE_INFO_NEEDED", "WashCarts: We need more information for case {{case_id}}. Upload details securely: {{link}}", "WashCarts: Necesitamos más información del caso {{case_id}}. Envíala de forma segura: {{link}}", "Authorized support requests evidence; secure upload only"],
    ["C_NO_WASHER", "WashCarts: No washer is available for {{order_id}}. Review rebooking or payment options: {{link}}", "WashCarts: No hay disponibilidad para {{order_id}}. Consulta opciones de reserva o pago: {{link}}", "Dispatch timed out; offer options only"],
    ["C_PARTIAL_SERVICE", "WashCarts: Wash {{order_id}} was partially completed. We're reviewing the final charge. Details: {{link}}", "WashCarts: El lavado {{order_id}} se completó en parte. Revisamos el cobro final: {{link}}", "Partial service confirmed; human billing review"],
    ["C_PAYMENT_ACTION", "WashCarts: Confirm your payment for {{order_id}} securely here: {{link}}", "WashCarts: Confirma el pago de {{order_id}} de manera segura aquí: {{link}}", "Processor requires authentication"],
    ["C_PAYMENT_FAILED", "WashCarts: Payment for {{order_id}} couldn't be processed. Update your payment method securely: {{link}}", "WashCarts: No pudimos procesar el pago de {{order_id}}. Actualiza tu forma de pago de manera segura: {{link}}", "Payment failure confirmed; secure payment page only"],
    ["C_REFUND_FAILED", "WashCarts: Your refund for {{order_id}} is delayed. Our team is reviewing it. Track: {{link}}", "WashCarts: Tu reembolso de {{order_id}} está retrasado. Nuestro equipo está revisándolo: {{link}}", "Processor refund failed; team is actually reviewing"],
    ["C_RESCHEDULE_CONFIRMED", "WashCarts: Your wash {{order_id}} is rescheduled to {{date_time}}. Details: {{link}}", "WashCarts: Tu lavado {{order_id}} se reprogramó para {{date_time}}. Detalles: {{link}}", "New appointment confirmed"],
    ["C_SCOPE_CHANGE", "WashCarts: A change is requested for {{order_id}}. New total: {{amount}}. Review before approving: {{link}}", "WashCarts: Hay un cambio propuesto para {{order_id}}. Nuevo total: {{amount}}. Revisa antes de aprobar: {{link}}", "Change request created; no extra charge before approval"],
    ["C_VEHICLE_CHECK", "WashCarts: Your washer needs to confirm vehicle details before starting {{order_id}}. Review: {{link}}", "WashCarts: Hay que confirmar los datos del vehículo antes de iniciar {{order_id}}. Revisa: {{link}}", "Precheck requires customer response"],
    ["C_WASHER_DELAYED", "WashCarts: Your washer is running late. Updated arrival: {{eta}}. View options: {{link}}", "WashCarts: Tu lavado lleva retraso. Llegada estimada: {{eta}}. Consulta opciones: {{link}}", "Washer more than 15 minutes late (K59)"],
    ["C_WASH_PAUSED", "WashCarts: Wash {{order_id}} is paused. Our team will help with next steps. Details: {{link}}", "WashCarts: Tu lavado {{order_id}} está en pausa. Te ayudaremos con los siguientes pasos: {{link}}", "Safety/access issue verified; no sensitive reason"],
  ] },
  { n: 3, name: "Washer — conditional SMS", rule: "No routine washer SMS; use only for time-sensitive exceptions after channel checks.", rows: [
    ["W_ACCESS_REPLY", "WashCarts: There is a new access update for {{order_id}}. Check the app before proceeding: {{link}}", "WashCarts: Hay una novedad sobre el acceso a {{order_id}}. Consulta la app antes de continuar: {{link}}", "Customer response received in app; no code in SMS"],
    ["W_ACCOUNT_CLOSED", "WashCarts: A decision about your account is available. Review your options and access payment records: {{link}}", "WashCarts: Hay una decisión sobre tu cuenta. Revisa tus opciones y accede a tus registros de pago: {{link}}", "Authorized final decision and appeal/records access"],
    ["W_ACCOUNT_HOLD", "WashCarts: Your account is on hold. View the reason, review date and appeal options: {{link}}", "WashCarts: Tu cuenta está en pausa. Consulta el motivo, la fecha de revisión y cómo apelar: {{link}}", "Authorized temporary hold decision; reason and review date in app"],
    ["W_ACCOUNT_RESTRICTED", "WashCarts: Some account features are temporarily restricted. Review the reason and request a review: {{link}}", "WashCarts: Algunas funciones de tu cuenta están restringidas temporalmente. Revisa el motivo o solicita una revisión: {{link}}", "Authorized restriction with notice in app; not guilt, no earnings freeze"],
    ["W_CASE_INFO_NEEDED", "WashCarts: Please provide your response for case {{case_id}} through the secure portal: {{link}}", "WashCarts: Envía tu respuesta sobre el caso {{case_id}} mediante el portal seguro: {{link}}", "Case reviewer requests explanation/evidence"],
    ["W_DOCUMENT_EXPIRED", "WashCarts: A required document expired. Check which offers are restricted and how to update it: {{link}}", "WashCarts: Venció un documento obligatorio. Revisa las ofertas restringidas y cómo actualizarlo: {{link}}", "Verified expiration; actual restrictions scope accessible"],
    ["W_ETA_NEEDED", "WashCarts: Please update your estimated arrival for {{order_id}} in the app: {{link}}", "WashCarts: Actualiza tu hora estimada de llegada para {{order_id}} en la app: {{link}}", "Accepted job ETA update required by actual service coordination"],
    ["W_JOB_CANCELED", "WashCarts: Wash {{order_id}} is canceled. Review job and any applicable earnings details: {{link}}", "WashCarts: Cancelamos el lavado {{order_id}}. Consulta los detalles y los pagos que correspondan: {{link}}", "Cancellation recorded; no automatic payout change"],
    ["W_JOB_REASSIGNED", "WashCarts: Wash {{order_id}} was reassigned. Review the details or contact support: {{link}}", "WashCarts: Reasignamos el lavado {{order_id}}. Consulta los detalles o contacta a soporte: {{link}}", "Assignment removed under applicable policy; support path"],
    ["W_JOB_UPDATED", "WashCarts: Details changed for {{order_id}}. Review and confirm any proposed changes: {{link}}", "WashCarts: Cambiaron los detalles de {{order_id}}. Revisa y confirma los cambios propuestos: {{link}}", "Accepted job changed; washer must review if new scope/time/pay"],
    ["W_PAYOUT_FAILED", "WashCarts: Your payout couldn't be sent. Review the issue securely: {{link}}", "WashCarts: No pudimos enviar tu pago. Revisa el problema de forma segura: {{link}}", "Processor confirms failure; secure remediation"],
    ["W_SCOPE_DECISION", "WashCarts: Your change request for {{order_id}} has an update. Review the decision: {{link}}", "WashCarts: Hay una respuesta a tu solicitud de cambio de {{order_id}}. Consulta la decisión: {{link}}", "Customer decision recorded; do not imply acceptance unless actual"],
  ] },
  { n: 4, name: "Security — user requested", rule: "Only when legitimately requested, with abuse prevention.", rows: [
    ["A_LOGIN_CODE", "WashCarts: Your login code is {{code}}. Do not share it, even with support.", "WashCarts: Tu código de acceso es {{code}}. No lo compartas, ni siquiera con soporte.", "User initiated login or verified challenge"],
    ["A_PASSWORD_RESET", "WashCarts: Use this secure link to reset your password: {{link}}. If you did not request it, ignore this message.", "WashCarts: Restablece tu contraseña aquí: {{link}}. Si no lo solicitaste, ignora este mensaje.", "User initiated password reset, secure flow"],
    ["A_PHONE_CHANGE_REQUEST", "WashCarts: Code to confirm your phone change: {{code}}. Do not share it.", "WashCarts: Código para confirmar el cambio de teléfono: {{code}}. No lo compartas.", "User-initiated phone change; issue code only to authorized verified recipient"],
    ["A_VERIFY_CODE", "WashCarts: Your verification code is {{code}}. It expires in {{minutes}} min. Do not share this code.", "WashCarts: Tu código de verificación es {{code}}. Vence en {{minutes}} min. No lo compartas.", "User initiated verification; generated OTP; one use; expiry enforced"],
  ] },
  { n: 5, name: "Security — risk-based", rule: "Send only when the configured security condition is met.", rows: [
    ["A_PASSWORD_CHANGED", "WashCarts: Your password changed. If this wasn't you, secure your account: {{link}}", "WashCarts: Cambió tu contraseña. Si no fuiste tú, protege tu cuenta: {{link}}", "Password update confirmed"],
    ["A_PHONE_CHANGED", "WashCarts: Your account phone number changed. If you did not request this, contact support: {{link}}", "WashCarts: Cambió el teléfono de tu cuenta. Si no lo solicitaste, contacta a soporte: {{link}}", "Confirmed phone change; prior verified channel if consent/allowed"],
    ["A_SECURITY_ALERT", "WashCarts: We noticed a new sign-in to your account. If this wasn't you, review your security: {{link}}", "WashCarts: Detectamos un nuevo acceso a tu cuenta. Si no fuiste tú, revisa tu seguridad: {{link}}", "Confirmed new device or suspicious sign-in; no sensitive identity data"],
  ] },
  { n: 6, name: "SMS preferences and keyword replies", rule: "Only for the actual consent/keyword event; provider or app sends a single response. Marketing and offer SMS opt-in confirmations stay disabled until the respective program launches.", rows: [
    ["S_CUSTOMER_OPT_IN", "WashCarts: You're enrolled in wash updates. Frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out.", "WashCarts: Recibirás avisos de tus lavados. Frecuencia variable. Pueden aplicar cargos por mensajes y datos. Envía HELP para ayuda, STOP para salir.", "Verified optional customer service SMS opt-in; immediate confirmation"],
    ["S_HELP_RESPONSE", "WashCarts: For help, contact {{support_contact}}. Reply STOP to opt out.", "WashCarts: Para ayuda, contacta a {{support_contact}}. Envía STOP para salir.", "Inbound HELP or equivalent; provider-approved response"],
    ["S_MARKETING_OPT_IN", "WashCarts: You're enrolled in promotional texts. Frequency varies. Msg & data rates may apply. HELP for help, STOP to opt out.", "WashCarts: Recibirás promociones por SMS. Frecuencia variable. Pueden aplicar cargos por mensajes y datos. HELP para ayuda, STOP para salir.", "FUTURE / DISABLED — Separate documented written marketing opt-in; immediate confirmation; not purchase condition"],
    ["S_OFFERS_OPT_IN", "WashCarts: You're enrolled in optional offer alerts. Frequency varies. Msg & data rates may apply. HELP for help, STOP to opt out.", "WashCarts: Recibirás avisos opcionales de ofertas. Frecuencia variable. Pueden aplicar cargos por mensajes y datos. HELP para ayuda, STOP para salir.", "FUTURE / DISABLED — Separate washer offer-alert consent; no marketing implication"],
    ["S_REOPT_IN", "WashCarts: Your SMS preferences were updated. Frequency varies. Msg & data rates may apply. HELP for help, STOP to opt out.", "WashCarts: Actualizamos tus preferencias de SMS. Frecuencia variable. Pueden aplicar cargos por mensajes y datos. HELP para ayuda, STOP para salir.", "Verified renewed opt-in with exact scope; no broad opt-in from ambiguous START"],
    ["S_STOP_CONFIRMATION", "WashCarts: You've opted out. No more texts from this number. Manage preferences in the app.", "WashCarts: Cancelamos tu suscripción a SMS. No recibirás más mensajes de este número. Gestiona tus preferencias en la app.", "Only one nonpromotional confirmation per opt-out; provider OR app sends, never both"],
    ["S_WASHER_OPT_IN", "WashCarts: You're enrolled in job and payout updates. Frequency varies. Msg & data rates may apply. HELP for help, STOP to opt out.", "WashCarts: Recibirás avisos de trabajos y pagos. Frecuencia variable. Pueden aplicar cargos por mensajes y datos. HELP para ayuda, STOP para salir.", "Verified optional accepted-job/payout SMS opt-in; immediate confirmation"],
  ] },
  { n: 7, name: "Operations — urgent exceptions", rule: "Escalate to the designated on-call person only when necessary.", rows: [
    ["I_CHARGEBACK", "WashCarts Ops: Payment dispute {{case_id}} opened. Review evidence and deadline: {{link}}", "WashCarts Ops: Se abrió la disputa de pago {{case_id}}. Revisa evidencias y plazo: {{link}}", "Processor dispute webhook verified; preserve case media"],
    ["I_DAMAGE_URGENT", "WashCarts Ops: Urgent damage report {{case_id}}. Review and preserve evidence: {{link}}", "WashCarts Ops: Reporte urgente de daños {{case_id}}. Revisa y conserva las evidencias: {{link}}", "Damage reported or suspected in chat; incident opened"],
    ["I_DISPATCH_TIMEOUT", "WashCarts Ops: Order {{order_id}} has no washer. Review dispatch options: {{link}}", "WashCarts Ops: El pedido {{order_id}} no tiene servicio asignado. Revisa opciones de asignación: {{link}}", "Open order exceeds dispatch SLA; alert assigned on-call role"],
    ["I_MISSING_ITEM_URGENT", "WashCarts Ops: Missing-item case {{case_id}} needs review: {{link}}", "WashCarts Ops: El caso de objeto perdido {{case_id}} requiere revisión: {{link}}", "Missing-item case opened; no names or accusations"],
    ["I_SAFETY_URGENT", "WashCarts Ops: Urgent safety case {{case_id}}. Follow incident protocol: {{link}}", "WashCarts Ops: Caso urgente de seguridad {{case_id}}. Sigue el protocolo de incidentes: {{link}}", "Real safety issue escalated; emergency protocol separate"],
    ["I_SMS_FAILURE", "WashCarts Ops: A critical notification failed. Review delivery incident {{case_id}}: {{link}}", "WashCarts Ops: Falló una notificación crítica. Revisa el incidente {{case_id}}: {{link}}", "High-priority notification failed; avoid alerting same failed SMS path alone"],
  ] },
]

/* cost rules from WashCarts_SMS_Cost_Control_Policy.json → pilot_limits */
const LIMITS = { routine_customer_sms_messages_per_booking: 2, routine_washer_sms_messages_per_booking: 0, routine_staff_sms_messages_per_booking: 0, optional_offer_sms_enabled: false, marketing_sms_enabled: false, deduplication_window_hours: 24 }
const TOTAL = SMS_GROUPS.reduce((a, g) => a + g.rows.length, 0)

/* K59 (18 Dec): the pilot is a web site, so there is no push. Which channel each template uses in the pilot */
const TEXT = ['C_BOOKING_CONFIRMED', 'C_WASH_COMPLETED', 'C_WASHER_DELAYED', 'A_LOGIN_CODE', 'A_VERIFY_CODE', 'A_PHONE_CHANGE_REQUEST', 'A_PHONE_CHANGED', 'A_SECURITY_ALERT', 'S_CUSTOMER_OPT_IN', 'S_HELP_RESPONSE', 'S_REOPT_IN', 'S_STOP_CONFIRMATION', 'S_WASHER_OPT_IN']
const OFF = ['A_PASSWORD_RESET', 'A_PASSWORD_CHANGED', 'S_MARKETING_OPT_IN', 'S_OFFERS_OPT_IN']
export const channelOf = (k, n) => OFF.includes(k) ? 'Off' : TEXT.includes(k) || n === 7 ? 'Text' : n === 3 ? 'Email + job page' : 'Email + wash page'
const Chan = ({ c }) => <Badge tone={c === 'Text' ? 'info' : c === 'Off' ? '' : 'ok'}>{c}</Badge>
/* K59: what replaces the reminder, on-the-way and arrived texts in the pilot. Drafts, read-only */
export const EMAIL_ROWS = [
  ['E_REMINDER', 'Your wash {{order_id}} is tomorrow, {{date_time}}. Change or cancel free before it starts: {{link}}', 'The evening before the wash'],
  ['E_ON_THE_WAY', '{{washer_first_name}} is on the way to your car for wash {{order_id}}. Follow along: {{link}}', 'Washer taps “On my way”'],
  ['E_ARRIVED', '{{washer_first_name}} has arrived for wash {{order_id}}. You don’t need to be there. Details: {{link}}', 'Washer taps “I’ve arrived”'],
]
/* a text is 160 characters; longer ones (or ones with accents, 70) are sent in parts */
const segs = (x) => { const uni = /[^\x00-\x7F]/.test(x), one = uni ? 70 : 160, part = uni ? 67 : 153; return x.length <= one ? 1 : Math.ceil(x.length / part) }
const TOKEN = /(\{\{[a-z_]+\}\})/g, tokens = (x) => (x.match(TOKEN) || []).slice().sort().join(' ')
/* S-14.1: what happens to one text that does not arrive (sample; the retry itself is software) */
function Delivery() {
  const [at, setAt] = useState(0), [mail, setMail] = useState(true)
  const steps = ['Sent', 'Not delivered', 'Retried once', mail ? 'Emailed' : 'Sent to the team']
  const note = ['The provider accepted the text.', 'The provider reports that the phone did not receive it.', 'The same text is sent one more time, a few minutes later.', mail ? 'Still not delivered: the same message goes to the customer’s email.' : 'Still not delivered and no email on the account: the team gets it and calls the customer.'][at]
  return <div className="card stack" id="sms-delivery" style={{ '--g': '10px' }}>
    <div className="row between wrap"><span><b>Delivery: what happens when a text does not arrive</b><span className="muted small" style={{ display: 'block' }}>Sample for <code className="sms-key">C_BOOKING_CONFIRMED</code>. The retry itself is done by the software with the text provider.</span></span>
      <label className="row small" style={{ '--g': '8px' }}><Switch on={mail} onChange={setMail} label="The customer has an email" />The customer has an email</label></div>
    <ol className="sms-steps">{steps.map((x, k) => <li key={x} className={k < at ? 'on' : k === at ? 'now' : ''} aria-current={k === at ? 'step' : undefined}><i>{k + 1}</i><span>{x}</span></li>)}</ol>
    <span className="small" id="sms-delivery-note">{note}</span>
    <div className="row wrap"><Btn kind="sm line" disabled={at >= 3} onClick={() => setAt(at + 1)}>Sample: next step</Btn><Btn kind="sm ghost" disabled={!at} onClick={() => setAt(0)}>Start again</Btn></div></div>
}
/* E-30.7 (later): edit one template: English and Spanish side by side, placeholders locked, length and parts */
function EditSheet({ row, onClose }) {
  const { s, set, toast } = useStore(), [k, en0, es0] = row, saved = ((s.smsDrafts || {})[k]) || {}
  const [en, setEn] = useState(saved.en || en0), [sp, setSp] = useState(saved.es || es0)
  const bad = tokens(en) !== tokens(en0) || tokens(sp) !== tokens(es0)
  const Side = ({ id, label, v, on, lang }) => <label className="field"><span>{label}</span><textarea id={id} className="input sms-edit" rows={5} lang={lang} value={v} onChange={(e) => on(e.target.value)} /><small className="muted xs" id={id + '-count'}>{v.length} characters · {segs(v)} {segs(v) > 1 ? 'parts' : 'part'}</small></label>
  return <Sheet net open onClose={onClose} title={'Edit ' + k}>
    <span className="row"><P2Tag later /><span className="muted small">Saved as a draft. Nothing is sent, and the template stays switched off.</span></span>
    <div className="sms-two">{Side({ id: 'sms-en', label: 'English (US)', v: en, on: setEn, lang: 'en' })}{Side({ id: 'sms-es', label: 'Español (US)', v: sp, on: setSp, lang: 'es' })}</div>
    <div className="row wrap" style={{ '--g': '6px' }}><span className="muted xs">Placeholders (locked):</span>{(en0.match(TOKEN) || []).map((x, n) => <code key={n} className="sms-key">{x}</code>)}</div>
    {bad && <span className="small" id="sms-locked" style={{ color: 'var(--bad)' }}>A placeholder was changed or removed. Keep every {'{{placeholder}}'} exactly as it is in both languages.</span>}
    <div className="row wrap"><Btn disabled={bad || !en.trim() || !sp.trim()} onClick={() => { set((p) => ({ smsDrafts: { ...(p.smsDrafts || {}), [k]: { en, es: sp } } })); toast('Draft saved'); onClose() }}>Save draft</Btn><Btn kind="ghost" onClick={onClose}>Cancel</Btn></div></Sheet>
}
/* Text messages: the pilot list, read-only. Every template is a draft and switched off; nothing is sent from the prototype. */
export function SmsTemplates() {
  const { s } = useStore()
  const [g, setG] = useState(0), [es, setEs] = useState(false), [edit, setEdit] = useState(null)
  const p2 = !pilotOnly(s), drafts = s.smsDrafts || {}
  const showEs = es && !pilotOnly(s)
  const groups = SMS_GROUPS.filter((x) => !g || x.n === g)
  return <Page w="1320px" title="Text messages" sub={`Pilot list: ${TOTAL} templates in ${SMS_GROUPS.length} groups. Review copy; nothing is sent.`}>
    <div className="banner warn" id="sms-draft"><span><b>Draft, disabled.</b> Every template below is a draft and is switched off. Check permissions, provider enrollment and timing before any of them is turned on.</span></div>
    <div className="grid sms-sum" style={{ '--min': '200px' }}>
      <div className="card flat" id="sms-routine"><div className="big">{LIMITS.routine_customer_sms_messages_per_booking} + 1</div><span className="small muted">{LIMITS.routine_customer_sms_messages_per_booking} routine texts per booking (booking confirmed, wash complete) + 1 late-washer text, only when the washer is over 15 minutes late</span></div>
      <div className="card flat"><div className="big">{LIMITS.routine_washer_sms_messages_per_booking}</div><span className="small muted">routine texts to washers or staff</span></div>
      <div className="card flat"><div className="big">{LIMITS.marketing_sms_enabled || LIMITS.optional_offer_sms_enabled ? 'On' : 'Off'}</div><span className="small muted">marketing and job-offer texts</span></div>
      <div className="card flat"><div className="big">{LIMITS.deduplication_window_hours} h</div><span className="small muted">no duplicate of the same text for the same event</span></div>
    </div>
    {/* S-14.1, S-14.2: delivery and quiet-hours rules */}
    <ul className="sms-rules small" id="sms-rules"><li><b>Undelivered text.</b> It is retried once. If it still does not arrive, the message goes by email when we have one, otherwise to the team.</li><li><b>Quiet hours.</b> Non-urgent texts between 9 PM and 8 AM wait until 8 AM. Reminders are emails, so they are not held back. Only codes, security texts and the late-washer text are sent at once.</li><li><b>Channel in the pilot (K59).</b> The pilot is a web site, so there is no push. The reminder, “on the way” and “arrived” go by email and show on the wash page. A text is used for the booking confirmation, the completed wash and a washer who is more than 15 minutes late.</li></ul>
    <Delivery />
    <div className="row wrap between">
      <div className="row wrap sms-filter" style={{ '--g': '8px' }}>
        <button className={'chip' + (!g ? ' on' : '')} aria-pressed={!g} onClick={() => setG(0)}>All · {TOTAL}</button>
        {SMS_GROUPS.map((x) => <button key={x.n} className={'chip' + (g === x.n ? ' on' : '')} aria-pressed={g === x.n} onClick={() => setG(x.n)}>{x.name} · {x.rows.length}</button>)}
        <button className={'chip' + (g === 8 ? ' on' : '')} aria-pressed={g === 8} onClick={() => setG(8)}>Customer — email and wash page · {EMAIL_ROWS.length}</button>
      </div>
      <span className="row" style={{ '--g': '8px' }}><Phase2><label className="row small" style={{ '--g': '8px' }}><Switch on={es} onChange={setEs} label="Show Spanish text" />Show Spanish text</label></Phase2></span>
    </div>
    {groups.map((x) => <section key={x.n} className="stack" style={{ '--g': '10px' }} data-group={x.n}>
      <div><h2 className="h2">{x.n}. {x.name} ({x.rows.length})</h2><p className="muted small">{x.rule}</p></div>
      <div className="card scrollx" style={{ padding: 0 }}><table className="t rc sms-t"><thead><tr><th>Template key</th><th>English (US)</th>{showEs && <th>Español (US)</th>}<th>Routing / trigger</th><th>Channel in the pilot</th><th>Status</th>{p2 && <th><P2Tag later /></th>}</tr></thead>
        <tbody>{x.rows.map(([k, en, sp, tr]) => <tr key={k} data-key={k}><td><code className="sms-key">{k}</code></td><td data-l="English (US)" className="sms-txt">{(drafts[k] || {}).en || en}</td>{showEs && <td data-l="Español (US)" className="sms-txt" lang="es">{(drafts[k] || {}).es || sp}</td>}<td data-l="Routing / trigger" className="muted small">{tr}</td><td data-l="Channel in the pilot" data-chan={channelOf(k, x.n)}><Chan c={channelOf(k, x.n)} /></td><td data-l="Status"><Badge>Draft, disabled</Badge>{drafts[k] && <span className="muted xs" style={{ display: 'block' }}>Edited draft saved</span>}</td>{p2 && <td><button className="btn sm ghost" data-edit={k} onClick={() => setEdit([k, en, sp])}>Edit</button></td>}</tr>)}</tbody></table></div>
    </section>)}
    {/* K59: the messages that are emails in the pilot. Read-only drafts; not part of the 48 text templates */}
    {(!g || g === 8) && <section className="stack" style={{ '--g': '10px' }} data-egroup="8" id="sms-email">
      <div><h2 className="h2">Customer — email and wash page ({EMAIL_ROWS.length})</h2><p className="muted small">Not texts. These go by email and show on the customer’s wash page. Read-only drafts; the wording is not final.</p></div>
      <div className="card scrollx" style={{ padding: 0 }}><table className="t rc sms-t"><thead><tr><th>Message key</th><th>English (US)</th><th>Trigger</th><th>Channel in the pilot</th><th>Status</th></tr></thead>
        <tbody>{EMAIL_ROWS.map(([k, en, tr]) => <tr key={k} data-ekey={k}><td><code className="sms-key">{k}</code></td><td data-l="English (US)" className="sms-txt">{en}</td><td data-l="Trigger" className="muted small">{tr}</td><td data-l="Channel in the pilot"><Chan c="Email + wash page" /></td><td data-l="Status"><Badge>Draft</Badge></td></tr>)}</tbody></table></div>
    </section>}
    {edit && p2 && <EditSheet row={edit} onClose={() => setEdit(null)} />}
  </Page>
}

/* Team panel, round 5 (18 Dec 2026): four pages of their own.
   TeamRevenue  #t-revenue  E-20.1 … E-20.4, S-20.5, S-20.7 (Phase 2)
   TeamMetrics  #t-metrics  E-31.1 … E-31.7 (Phase 2; E-31.6 and E-31.7 are Later)
   TeamLog      #t-log      E-27.5 (Phase 2)
   TeamSignIn   #t-signin   E-1.9 (Phase 1)
   Sample data only. Figures come from the store's requests, payouts and issues where they exist; rows marked "sample" fill what the store does not hold yet. */
import { Download, AlertTriangle, ShieldCheck, LogIn, Target } from 'lucide-react'
import React, { useState } from 'react'
import { Btn, Badge, Seg, Row, KV, Section, Empty, Sheet, Logo, P2Tag, Phase2, NetGuard, NetNote } from '@/components/ui'
import { A, go } from '@/lib/router'
import { useStore } from '@/store/use-store'
import { SERVICES } from '@/config/services'
import { pilotOnly } from '@/config/phases'
import { washerOf } from '@/features/matching/utils/matching'
import { Page } from '@/components/layout/page'

const D = 864e5
const usd = (n) => { const a = Math.abs(n), t = Number.isInteger(a) ? String(a) : a.toFixed(2); return (n < 0 ? '−$' : '$') + t }
const pct = (a, b) => b ? Math.round((a / b) * 100) : 0
const sum = (l, f) => Math.round(l.reduce((a, x) => a + f(x), 0) * 100) / 100
const day = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
/* when a job was completed: the store keeps a timestamp on newer jobs and a short label ("Dec 3", "Yesterday") on older ones */
const jobTime = (r) => r.paidAt || r.doneAt || (r.ago === 'Today' ? Date.now() - 36e5 : r.ago === 'Yesterday' ? Date.now() - D : /^[A-Z][a-z]{2} \d/.test(r.ago || '') ? Date.parse(r.ago + ', 2026') || 0 : Date.now())
const PERIODS = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['all', 'All time']]
const inPeriod = (t, p) => p === 'all' || (!!t && Date.now() - t <= Number(p) * D)
const isDispute = (i) => /dispute/i.test(i.kind || '')
/* the hosted viewer blocks file downloads, so Export CSV opens the table as text with a Copy button; nothing leaves the prototype */
let showCsv = null
const saveCsv = (name, rows) => { const csv = rows.map((r) => r.map((c) => `"${String(c === undefined || c === null ? '' : c).replace(/"/g, '""')}"`).join(',')).join('\n'); if (showCsv) showCsv({ name, csv, n: rows.length - 1 }) }
function CsvSheet() { const { toast } = useStore(), [c, setC] = useState(null)
  React.useEffect(() => { showCsv = setC; return () => { showCsv = null } }, [])
  const copy = async () => { try { await navigator.clipboard.writeText(c.csv); toast('Copied') } catch { const el = document.getElementById('csv-text'); if (el) { el.focus(); el.select() } toast('Text selected: copy it from here') } }
  return <Sheet open={!!c} onClose={() => setC(null)} title="Export CSV">{c && <><span className="muted small" id="csv-name">{c.name} · {c.n} row{c.n === 1 ? '' : 's'}. Copy the text and paste it into a spreadsheet.</span>
    <textarea id="csv-text" className="input tp-csv" readOnly rows={10} value={c.csv} onFocus={(e) => e.target.select()} />
    <div className="row wrap"><Btn id="csv-copy" onClick={copy}>Copy</Btn><Btn kind="ghost" onClick={() => setC(null)}>Done</Btn></div></>}</Sheet> }

/* Phase 2 pages with the "Pilot only" switch on */
function NotInPilot({ title, id }) {
  return <Page w="760px" title={title}><div className="card stack" id={id} style={{ '--g': '10px' }}><b>Not in the pilot</b>
    <span className="muted small">This page is planned for Phase 2. The pilot runs without it. Turn off “Pilot only (Phase 1)” in the Prototype panel to see the design.</span>
    <span className="row"><A to="t-home" className="btn sm line">Back to Today</A></span></div></Page>
}
const Tile = ({ id, big, label, sub, tone }) => <div className={'card ' + (tone || 'flat')} id={id}><div className="big">{big}</div><span className={'small' + (tone ? '' : ' muted')}>{label}</span>{sub && <span className="muted xs" style={{ display: 'block', marginTop: 4 }}>{sub}</span>}</div>
const SampleNote = ({ children }) => <span className="muted xs">{children}</span>

/* ───────────── Revenue ───────────── */
/* sample jobs the store does not hold as requests: r1031 and r1033 are in the paid Dec 4 payout */
const MORE_JOBS = [
  { id: 'r1033', customer: 'Noah Kim', service: 'exterior', size: 'Sedan', area: 'Redwood City', price: 50, payout: 42, washerId: 'w1', at: 16, creditUsed: 10, creditWhy: 'Late washer' },
  { id: 'r1031', customer: 'Elena Cruz', service: 'exterior', size: 'Large SUV or truck', area: 'Redwood City', price: 80, payout: 42, washerId: 'w1', at: 18, refunded: 15, refundWhy: 'Partial refund: wheels were missed' },
]
/* what Stripe reports where it is not the same as our record (sample) */
const STRIPE_SAYS = { r1033: { sent: 40, why: 'Stripe shows a $40 transfer for this job; our record says $42.' } }
const FEE = (paid) => paid > 0 ? Math.round((paid * 0.029 + 0.3) * 100) / 100 : 0

/* one line per completed, charged job */
function useJobs() {
  const { s } = useStore()
  const paidOut = new Set(s.payouts.filter((p) => p.paid).flatMap((p) => p.jobs)), waiting = new Set(s.payouts.filter((p) => !p.paid && !p.failed).flatMap((p) => p.jobs)), failed = new Set(s.payouts.filter((p) => p.failed).flatMap((p) => p.jobs))
  const real = s.requests.filter((r) => r.status === 'paid' && typeof r.price === 'number').map((r) => ({ ...r, t: jobTime(r) }))
  const more = MORE_JOBS.filter((m) => !real.some((r) => r.id === m.id)).map((m) => ({ ...m, t: Date.now() - m.at * D, sample: true }))
  return [...real, ...more].sort((a, b) => b.t - a.t).map((r) => {
    const credit = r.creditUsed || 0, paid = Math.max(0, r.price - credit), fee = FEE(paid + (r.tip || 0)), tip = r.tip || 0
    /* S-20.7: refunds and disputes come off the job's own line */
    const adj = []
    if (r.refunded) adj.push({ label: r.refundWhy || 'Refund to the customer', amount: -r.refunded })
    s.issues.filter((i) => isDispute(i) && i.req === r.id).forEach((i) => { const won = /won/i.test(i.status || ''); adj.push({ label: won ? 'Payment dispute won: the amount came back' : `Payment dispute (${(i.status || 'open').toLowerCase()}): the bank holds the charge`, amount: won ? 0 : -Math.max(0, paid - (r.refunded || 0)) }) })
    const adjTotal = sum(adj, (a) => a.amount), margin = Math.round((r.price - fee - r.payout) * 100) / 100, kept = Math.round((paid - fee - r.payout + adjTotal) * 100) / 100
    const st = STRIPE_SAYS[r.id] || {}, dispute = adj.some((a) => /dispute \(/.test(a.label))
    const sentOurs = paidOut.has(r.id) || (!waiting.has(r.id) && !failed.has(r.id) && Date.now() - r.t > 7 * D) ? r.payout + tip : 0, pendOurs = r.payout + tip - sentOurs
    const diffs = [st.why, dispute && 'Stripe shows this charge as disputed and holds the amount; our record still counts it as charged.', failed.has(r.id) && 'The bank returned the transfer. Stripe shows it as returned; the amount waits here as pending.'].filter(Boolean)
    return { ...r, credit, paid, fee, tip, adj, adjTotal, kept, w: washerOf(s, r.washerId), svc: (SERVICES[r.service] || {}).name || r.service,
      /* S-20.5: the credit is larger than what the job would have kept */
      loss: credit > 0 && credit > margin,
      charged: paid + tip, stripeCharged: dispute ? 0 : paid + tip, sentOurs, stripeSent: st.sent !== undefined ? st.sent : sentOurs, pendOurs, diffs }
  })
}
const groupBy = (jobs, f) => { const m = new Map(); jobs.forEach((j) => { const k = f(j) || 'Other', g = m.get(k) || { k, n: 0, orders: 0, kept: 0 }; g.n++; g.orders += j.price; g.kept += j.kept; m.set(k, g) }); return [...m.values()].sort((a, b) => b.orders - a.orders) }
const Breakdown = ({ id, title, rows }) => <div className="card scrollx" style={{ padding: 0 }}><table className="t tp-t" id={id}><thead><tr><th>{title}</th><th className="r">Jobs</th><th className="r">Orders</th><th className="r">Kept</th></tr></thead>
  <tbody>{rows.map((g) => <tr key={g.k}><td>{g.k}</td><td className="num r">{g.n}</td><td className="num r">{usd(g.orders)}</td><td className="num r">{usd(Math.round(g.kept * 100) / 100)}</td></tr>)}</tbody></table></div>

/* sample credits the store does not hold: given after a problem, used on a later wash */
const MORE_CREDITS = [
  { kind: 'given', reason: 'Late washer', amount: 10, job: 'r1024', at: 24 }, { kind: 'given', reason: 'Re-wash was not possible', amount: 20, job: 'r1026', at: 12 },
  { kind: 'given', reason: 'No washer found in time', amount: 10, job: 'r1034', at: 5 }, { kind: 'used', reason: 'Late washer', amount: 10, job: 'r1033', at: 16 },
]
function useCredits() {
  const { s } = useStore(), out = []
  s.requests.forEach((r) => { const t = jobTime(r), why = (s.issues.find((i) => i.req === r.id && /credit/i.test(i.status || '')) || {}).kind
    const lines = (r.log || []).filter((l) => /\$\d+ credit (added|given)/i.test(l[0]))
    lines.forEach((l) => out.push({ kind: 'given', amount: Number(/\$(\d+) credit/i.exec(l[0])[1]), job: r.id, t, reason: why || (/late/i.test((r.log || []).map((x) => x[0]).join(' ')) ? 'Late washer' : /founder|new time/i.test(l[0]) ? 'No washer found in time' : 'Other') }))
    if (!lines.length && r.creditGiven) out.push({ kind: 'given', amount: r.creditGiven, job: r.id, t, reason: r.founderOut ? 'No washer found in time' : 'Other' })
    if (r.creditUsed) out.push({ kind: 'used', amount: r.creditUsed, job: r.id, t, reason: r.creditWhy || 'Other' }) })
  MORE_CREDITS.forEach((c) => out.push({ ...c, t: Date.now() - c.at * D, sample: true }))
  return out.sort((a, b) => b.t - a.t)
}

function JobSheet({ j, onClose }) {
  if (!j) return null
  return <Sheet open onClose={onClose} title={`${j.id} · ${j.customer}`}><div className="stack" id="rev-job" style={{ '--g': '10px' }}>
    <span className="row wrap" style={{ '--g': '6px' }}><P2Tag />{j.loss && <Badge tone="bad">Loss</Badge>}{j.sample && <Badge>Sample row</Badge>}<span className="muted small">{j.svc} · {j.size} · {j.area} · {day(j.t)}</span></span>
    {/* E-20.2: the job line by line */}
    <KV rows={[['Order price', usd(j.price)], ['Credit', j.credit ? `${usd(-j.credit)}${j.creditWhy ? ' · ' + j.creditWhy : ''}` : '$0'], ['Customer paid', usd(j.paid)], ['Stripe fee', usd(-j.fee)], ['Washer payout', `${usd(-j.payout)}${j.w ? ' · ' + j.w.name : ''}`], ['Tip passed on', j.tip ? `${usd(j.tip)} · all of it goes to the washer` : '$0'],
      ...j.adj.map((a, k) => ['Adjustment' + (j.adj.length > 1 ? ' ' + (k + 1) : ''), `${usd(a.amount)} · ${a.label}`]), ['Kept', <b className={j.kept < 0 ? 'tp-neg' : ''}>{usd(j.kept)}</b>]]} />
    {j.loss && <div className="banner warn" id="rev-loss-note"><AlertTriangle size={18} /><span>The {usd(j.credit)} credit is larger than what this job would have kept ({usd(Math.round((j.price - j.fee - j.payout) * 100) / 100)}). It counts under “Jobs at a loss”.</span></div>}
    <SampleNote>Stripe fee is a sample rate (2.9% + $0.30 per charge). The tip is charged with the wash and is not part of “Kept”.</SampleNote>
    <span className="row wrap">{!j.sample && <A to={'t-req-' + j.id} className="btn sm line" onClick={onClose}>Open the request</A>}<Btn kind="sm ghost" onClick={onClose}>Close</Btn></span></div></Sheet>
}

export function TeamRevenue() {
  const { s, toast } = useStore(), [per, setPer] = useState('30'), [tab, setTab] = useState('jobs'), [open, setOpen] = useState(null), [onlyDiff, setOnlyDiff] = useState(false)
  const all = useJobs(), credits = useCredits()
  if (pilotOnly(s)) return <NotInPilot title="Revenue" id="rev-off" />
  const jobs = all.filter((j) => inPeriod(j.t, per)), cur = all.find((j) => j.id === open)
  const T = { orders: sum(jobs, (j) => j.price), payouts: sum(jobs, (j) => j.payout), fees: sum(jobs, (j) => j.fee), credit: sum(jobs, (j) => j.credit), adj: sum(jobs, (j) => j.adjTotal), tips: sum(jobs, (j) => j.tip), kept: sum(jobs, (j) => j.kept), loss: jobs.filter((j) => j.loss) }
  const perName = PERIODS.find((p) => p[0] === per)[1].toLowerCase()
  const exportJobs = () => { saveCsv(`washcarts-revenue-${per}.csv`, [['Job', 'Date', 'Service', 'Vehicle', 'Area', 'Order price', 'Credit', 'Customer paid', 'Stripe fee', 'Washer payout', 'Tip passed on', 'Adjustments', 'Kept', 'Loss'], ...jobs.map((j) => [j.id, day(j.t), j.svc, j.size, j.area, j.price, j.credit, j.paid, j.fee, j.payout, j.tip, j.adjTotal, j.kept, j.loss ? 'yes' : ''])]) }
  /* E-20.3: our records next to Stripe's */
  const C = { charged: sum(jobs, (j) => j.charged), sCharged: sum(jobs, (j) => j.stripeCharged), sent: sum(jobs, (j) => j.sentOurs), sSent: sum(jobs, (j) => j.stripeSent), pend: sum(jobs, (j) => j.pendOurs) }
  const differs = jobs.filter((j) => j.diffs.length), checkRows = onlyDiff ? differs : jobs
  /* E-20.4 */
  const cr = credits.filter((c) => inPeriod(c.t, per)), given = cr.filter((c) => c.kind === 'given'), used = cr.filter((c) => c.kind === 'used')
  const reasons = [...new Set(cr.map((c) => c.reason))].map((k) => ({ k, g: given.filter((c) => c.reason === k), u: used.filter((c) => c.reason === k) }))
  return <Page w="1080px" title={<>Revenue <P2Tag /></>} sub="What customers paid, what went to washers and to Stripe, and what WashCarts kept. Sample data."
    actions={<Seg options={PERIODS} value={per} onChange={setPer} />}>
    {/* S-26.6: the figures already loaded stay readable; a new export waits for the connection */}
    <NetNote id="net-line" />
    {/* E-20.1 tiles, S-20.5 "Jobs at a loss" */}
    <div className="grid" id="rev-tiles" style={{ '--min': '170px', '--g': '12px' }}>
      <Tile id="rev-orders" big={usd(T.orders)} label="Orders total" sub={`${jobs.length} completed job${jobs.length === 1 ? '' : 's'}, ${perName}`} />
      <Tile id="rev-payouts" big={usd(T.payouts)} label="Washer payouts" sub={T.tips ? `plus ${usd(T.tips)} in tips passed on` : 'tips are passed on in full'} />
      <Tile id="rev-fees" big={usd(T.fees)} label="Stripe fees" sub="sample rate: 2.9% + $0.30" />
      <Tile id="rev-kept" big={usd(T.kept)} label="Kept" tone="tint-mint" sub={`${pct(T.kept, T.orders)}% of orders`} />
      <Tile id="rev-loss" big={T.loss.length} label="Jobs at a loss" sub={T.loss.length ? T.loss.map((j) => j.id).join(', ') : 'none in this period'} />
    </div>
    <span className="muted small" id="rev-formula">Kept = orders {usd(T.orders)} − credits used {usd(T.credit)} − adjustments {usd(-T.adj)} − Stripe fees {usd(T.fees)} − washer payouts {usd(T.payouts)} = <b style={{ color: 'var(--ink)' }}>{usd(T.kept)}</b></span>
    <Seg options={[['jobs', 'Jobs'], ['breakdown', 'Breakdown'], ['stripe', `Stripe check${differs.length ? ' · ' + differs.length : ''}`], ['credits', 'Credits']]} value={tab} onChange={setTab} />

    {tab === 'jobs' && <Section title="Jobs" sub="One line per completed job. Open a line for the full breakdown." action={<NetGuard note={false}><Btn kind="sm line" icon={Download} onClick={exportJobs}>Export CSV</Btn></NetGuard>}>
      {jobs.length ? <div className="card scrollx" style={{ padding: 0 }}><table className="t tp-t" id="rev-jobs"><thead><tr><th>Job</th><th>Service</th><th>Area</th><th className="r">Customer paid</th><th className="r">Washer payout</th><th className="r">Stripe fee</th><th className="r">Kept</th></tr></thead>
        <tbody>{jobs.map((j) => <React.Fragment key={j.id}>
          <tr className="tap" data-job={j.id} tabIndex={0} role="button" aria-label={`Open ${j.id}`} onClick={() => setOpen(j.id)} onKeyDown={(e) => { if (e.key === 'Enter') setOpen(j.id) }}>
            <td><b>{j.id}</b> <span className="muted small">· {j.customer} · {day(j.t)}</span>{j.loss && <> <Badge tone="bad">Loss</Badge></>}{j.sample && <> <Badge>Sample row</Badge></>}</td>
            <td>{j.svc}<span className="muted small"> · {j.size}</span></td><td>{j.area}</td>
            <td className="num r">{usd(j.paid)}{j.credit ? <span className="muted xs" style={{ display: 'block' }}>{usd(j.credit)} credit used</span> : null}</td><td className="num r">{usd(j.payout)}</td><td className="num r">{usd(j.fee)}</td><td className={'num r' + (j.kept < 0 ? ' tp-neg' : '')}><b>{usd(j.kept)}</b></td></tr>
          {/* S-20.7: adjustments sit under the job line */}
          {j.adj.map((a, k) => <tr key={k} className="tp-adj" data-adj={j.id}><td colSpan={6}><span className="eyebrow">Adjustment</span> {a.label}</td><td className="num r">{usd(a.amount)}</td></tr>)}
        </React.Fragment>)}</tbody>
        <tfoot><tr><td colSpan={3}><b>Period total</b>{T.adj ? <span className="muted small"> · after {usd(-T.adj)} in adjustments</span> : null}</td><td className="num r">{usd(sum(jobs, (j) => j.paid))}</td><td className="num r">{usd(T.payouts)}</td><td className="num r">{usd(T.fees)}</td><td className="num r" id="rev-total-kept"><b>{usd(T.kept)}</b></td></tr></tfoot></table></div>
        : <Empty title="No completed jobs in this period" sub="Pick a longer period." />}
      <SampleNote>A refund or a dispute is taken off the job it belongs to and the period total is recalculated. It never changes a washer’s payout by itself.</SampleNote></Section>}

    {tab === 'breakdown' && <Section title="Breakdown" sub={`Orders and what was kept, ${perName}.`}>
      {jobs.length ? <div className="grid" style={{ '--min': '300px', '--g': '12px' }}><Breakdown id="rev-by-service" title="By service" rows={groupBy(jobs, (j) => j.svc + (j.addon ? ' + add-on' : ''))} /><Breakdown id="rev-by-vehicle" title="By vehicle type" rows={groupBy(jobs, (j) => j.size)} /><Breakdown id="rev-by-area" title="By area" rows={groupBy(jobs, (j) => j.area)} /></div>
        : <Empty title="No completed jobs in this period" sub="Pick a longer period." />}</Section>}

    {tab === 'stripe' && <Section title="Stripe check" sub="Our records next to what Stripe reports. Rows that differ are flagged." action={<label className="row small" style={{ '--g': '8px' }}><input type="checkbox" id="rev-only-diff" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} />Only rows that differ</label>}>
      <div className="grid" style={{ '--min': '200px', '--g': '12px' }}>
        <Tile id="chk-charged" big={usd(C.charged)} label="Charged" sub={<>Stripe: {usd(C.sCharged)} {C.charged !== C.sCharged && <Badge tone="bad">Differs by {usd(Math.abs(C.charged - C.sCharged))}</Badge>}</>} />
        <Tile id="chk-sent" big={usd(C.sent)} label="Sent to washers" sub={<>Stripe: {usd(C.sSent)} {C.sent !== C.sSent && <Badge tone="bad">Differs by {usd(Math.abs(Math.round((C.sent - C.sSent) * 100) / 100))}</Badge>}</>} />
        <Tile id="chk-pending" big={usd(C.pend)} label="Pending" sub="earned, waiting for the weekly payout" />
      </div>
      {checkRows.length ? <div className="card scrollx" style={{ padding: 0 }}><table className="t tp-t" id="rev-check"><thead><tr><th>Job</th><th className="r">Charged</th><th className="r">Stripe charged</th><th className="r">Sent to washer</th><th className="r">Stripe sent</th><th className="r">Pending</th><th>Check</th></tr></thead>
        <tbody>{checkRows.map((j) => <React.Fragment key={j.id}><tr data-check={j.id} className={j.diffs.length ? 'tp-flag' : ''}><td><b>{j.id}</b> <span className="muted small">· {day(j.t)}{j.w ? ' · ' + j.w.name : ''}</span></td>
          <td className="num r">{usd(j.charged)}</td><td className={'num r' + (j.charged !== j.stripeCharged ? ' tp-neg' : '')}>{usd(j.stripeCharged)}</td><td className="num r">{usd(j.sentOurs)}</td><td className={'num r' + (j.sentOurs !== j.stripeSent ? ' tp-neg' : '')}>{usd(j.stripeSent)}</td><td className="num r">{usd(j.pendOurs)}</td>
          <td>{j.diffs.length ? <Badge tone="bad">Differs</Badge> : <Badge tone="ok">Matches</Badge>}</td></tr>
          {j.diffs.map((d, k) => <tr key={k} className="tp-adj"><td colSpan={7}>{d}</td></tr>)}</React.Fragment>)}</tbody></table></div>
        : <Empty icon={ShieldCheck} title="Nothing differs" sub="Every row in this period matches Stripe." />}
      <SampleNote>Charged includes tips. “Stripe” figures are sample values standing in for the Stripe report.</SampleNote></Section>}

    {tab === 'credits' && <Section title="Credits" sub={`Credits given to customers and credits used on a wash, ${perName}.`}>
      <div className="grid" style={{ '--min': '200px', '--g': '12px' }}>
        <Tile id="cr-given" big={usd(sum(given, (c) => c.amount))} label="Given" sub={`${given.length} credit${given.length === 1 ? '' : 's'}`} />
        <Tile id="cr-used" big={usd(sum(used, (c) => c.amount))} label="Used" sub={`${used.length} wash${used.length === 1 ? '' : 'es'} · this is the cost in “Kept”`} />
        <Tile id="cr-open" big={usd(Math.max(0, sum(given, (c) => c.amount) - sum(used, (c) => c.amount)))} label="Given, not used yet" sub="may still be used on a later wash" />
      </div>
      {cr.length ? <><div className="card scrollx" style={{ padding: 0 }}><table className="t tp-t" id="cr-reasons"><thead><tr><th>Reason</th><th className="r">Given</th><th className="r">Used</th></tr></thead>
        <tbody>{reasons.map((x) => <tr key={x.k}><td>{x.k}</td><td className="num r">{x.g.length ? `${usd(sum(x.g, (c) => c.amount))} · ${x.g.length}` : '—'}</td><td className="num r">{x.u.length ? `${usd(sum(x.u, (c) => c.amount))} · ${x.u.length}` : '—'}</td></tr>)}</tbody></table></div>
        <div className="list" id="cr-list">{cr.map((c, k) => <Row key={k} title={`${usd(c.amount)} ${c.kind} · ${c.reason}`} sub={`${c.job} · ${day(c.t)}${c.sample ? ' · sample row' : ''}`} right={<Badge tone={c.kind === 'used' ? 'info' : ''}>{c.kind === 'used' ? 'Used' : 'Given'}</Badge>} />)}</div></>
        : <Empty title="No credits in this period" sub="Pick a longer period." />}</Section>}
    <JobSheet j={cur} onClose={() => setOpen(null)} />
  <CsvSheet /></Page>
}

/* ───────────── Numbers ───────────── */
const GOAL = { washes: 100, before: 30, end: Date.parse('2027-01-28T00:00:00') }
const FUNNEL = [['Opened the chat', 412], ['Gave a ZIP code', 268], ['Saw the price', 201], ['Added a card', 64]]
const SOURCES = [['Flyer or door hanger (QR code)', 31], ['A friend or neighbor', 22], ['Google search', 14], ['Nextdoor post', 9], ['Instagram', 5], ['Did not say', 19]]
const OUT_ZIPS = [['94025', 'Menlo Park', 7], ['94040', 'Mountain View', 5], ['94087', 'Sunnyvale', 2]]
const ACCEPT = { w1: [18, 21], w2: [9, 14], w3: [2, 9], w4: [0, 3], w5: [0, 2], w6: [0, 6] }
const Stat = ({ id, big, label, sub }) => <div className="card flat" id={id}><div className="big">{big}</div><span className="small">{label}</span>{sub && <span className="muted xs" style={{ display: 'block', marginTop: 4 }}>{sub}</span>}</div>

export function TeamMetrics() {
  const { s, toast } = useStore()
  if (pilotOnly(s)) return <NotInPilot title="Numbers" id="met-off" />
  const paid = s.requests.filter((r) => r.status === 'paid'), all = s.requests.filter((r) => r.status !== 'out' && r.status !== 'quote')
  /* E-31.5: the pilot goal */
  const done = Math.min(GOAL.washes, GOAL.before + paid.length), left = Math.max(0, Math.ceil((GOAL.end - Date.now()) / D))
  /* E-31.1: each step and how many were lost before it */
  const steps = [...FUNNEL, ['Wash completed', done]], top = steps[0][1]
  /* E-31.2: counts from the sample requests and issues */
  const cancelled = s.requests.filter((r) => r.status === 'cancelled').length, lateJobs = s.requests.filter((r) => (r.log || []).some((l) => /minutes late|running late/i.test(l[0]))).length
  const rewash = s.issues.filter((i) => /re-wash/i.test(i.kind || '')).length, lateMatch = s.requests.filter((r) => r.status === 'matching' && !r.wasOut && !r.night && r.since && Date.now() - r.since > (s.setup.matchMin || 15) * 6e4).length
  const matched = all.filter((r) => r.washerId).length + lateMatch, withArr = paid.length
  /* E-31.3: per washer, last 30 days */
  const month = (r) => Date.now() - jobTime(r) <= 30 * D
  const sup = s.washers.map((w) => { const j = paid.filter((r) => r.washerId === w.id && month(r)), [yes, sent] = ACCEPT[w.id] || [0, 0]; return { w, jobs: j.length, earned: j.reduce((a, r) => a + (r.payout || 0) + (r.tip || 0), 0), yes, sent } })
  const active = sup.filter((x) => x.jobs > 0), idle = sup.filter((x) => x.jobs === 0)
  /* E-31.4: out-of-area ZIP codes that asked for a wash */
  const zips = new Map(OUT_ZIPS.map(([z, a, n]) => [z, { z, a, n }]))
  s.requests.filter((r) => r.status === 'out' || r.wasOut || /^\d{5}$/.test(r.area || '')).forEach((r) => { const z = /^\d{5}$/.test(r.area || '') ? r.area : (/\b(\d{5})\b/.exec(r.address || '') || [])[1] || 'Unknown', g = zips.get(z) || { z, a: (r.address || '').split(', ').pop() || '', n: 0 }; g.n++; zips.set(z, g) })
  const zipRows = [...zips.values()].sort((a, b) => b.n - a.n), srcTotal = SOURCES.reduce((a, x) => a + x[1], 0)
  /* E-31.7: counts only, no names, phones, addresses or plates */
  const exportCsv = () => { saveCsv('washcarts-numbers.csv', [['Section', 'Measure', 'Value'], ...steps.map(([l, n]) => ['Funnel', l, n]), ['Operations', '15-minute promise kept', `${matched - lateMatch} of ${matched}`], ['Operations', 'Cancellations', cancelled], ['Operations', 'Re-washes', rewash], ['Supply', 'Active washers', active.length], ...sup.map((x, k) => ['Supply', `Washer ${k + 1}: jobs this month`, x.jobs]), ...SOURCES.map(([l, n]) => ['Sources', l, n]), ...zipRows.map((z) => ['Out-of-area ZIP', z.z, z.n])]) }
  return <Page w="1080px" title={<>Numbers <P2Tag /></>} sub="How the pilot is doing: the goal, where customers drop out, operations, washers, and where demand comes from. Sample data."
    actions={<Phase2 later><NetGuard note={false}><Btn kind="sm line" icon={Download} id="met-export" onClick={exportCsv}>Export CSV</Btn></NetGuard></Phase2>}>
    <Phase2 later tag={false}><NetNote id="net-line" /></Phase2>
    <Phase2 later tag={false}><span className="muted xs" id="met-export-note" style={{ marginTop: -12 }}>Export CSV: no personal data in the file. Counts only; washers are numbered, not named.</span></Phase2>
    <div className="card stack tint-mint" id="met-goal" style={{ '--g': '10px' }}><div className="row between wrap"><span className="row" style={{ '--g': '8px' }}><Target size={18} /><b>Pilot goal</b></span><span className="muted small">ends {new Date(GOAL.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span></div>
      <div className="big" id="met-goal-line">{done} of {GOAL.washes} washes · {left} day{left === 1 ? '' : 's'} left</div>
      <div className="tp-meter" role="progressbar" aria-valuemin={0} aria-valuemax={GOAL.washes} aria-valuenow={done} aria-label="Washes completed"><i style={{ width: pct(done, GOAL.washes) + '%' }} /></div>
      <span className="small">{left > 0 ? `${GOAL.washes - done} to go: about ${Math.max(1, Math.ceil((GOAL.washes - done) / Math.max(1, left / 7)))} a week.` : 'The pilot period has ended.'} <span className="muted">Sample: {GOAL.before} washes before this sample data, plus {paid.length} completed here.</span></span></div>

    <Section title="Funnel" sub="From opening the chat to a completed wash, and the drop at each step. Last 30 days (sample).">
      <div className="card stack" id="met-funnel" style={{ '--g': '10px' }}>{steps.map(([l, n], k) => { const prev = k ? steps[k - 1][1] : n, drop = k ? pct(prev - n, prev) : 0
        return <div key={l} className="tp-fun" data-step={k}><span className="tp-fun-l"><b>{l}</b>{k > 0 && <span className="muted xs">{pct(n, top)}% of everyone who opened the chat</span>}</span>
          <span className="tp-fun-bar"><i style={{ width: Math.max(1.5, pct(n, top)) + '%' }} /></span><b className="num tp-fun-n">{n}</b>
          <span className="tp-fun-d">{k > 0 ? <Badge tone={drop >= 50 ? 'bad' : drop >= 30 ? 'warn' : ''}>−{drop}% · {prev - n} left here</Badge> : <span className="muted xs">start</span>}</span></div> })}
        <span className="muted xs">The biggest drop is before “{steps.reduce((b, x, k) => k && (steps[k - 1][1] - x[1]) / steps[k - 1][1] > b.d ? { d: (steps[k - 1][1] - x[1]) / steps[k - 1][1], l: x[0] } : b, { d: 0, l: '' }).l}”.</span></div></Section>

    <Section title="Operations" sub="Matching, arrival and what went wrong.">
      <div className="grid" id="met-ops" style={{ '--min': '190px', '--g': '12px' }}>
        <Stat id="op-match" big="9 min" label="Time to match" sub="median, request to washer confirmed (sample)" />
        <Stat id="op-promise" big={pct(matched - lateMatch, matched) + '%'} label={`${s.setup.matchMin || 15}-minute promise kept`} sub={`${matched - lateMatch} of ${matched} requests${lateMatch ? ` · ${lateMatch} waiting past the promise now` : ''}`} />
        <Stat id="op-ontime" big={pct(withArr - Math.min(withArr, lateJobs), withArr) + '%'} label="On-time arrival" sub={`${Math.min(withArr, lateJobs)} of ${withArr} completed washes started over ${s.setup.lateMin || 15} minutes late`} />
        <Stat id="op-cancel" big={cancelled} label="Cancellations" sub={`${pct(cancelled, all.length)}% of ${all.length} requests`} />
        <Stat id="op-rewash" big={rewash} label="Re-washes" sub={`${pct(rewash, paid.length)}% of ${paid.length} completed washes`} />
      </div></Section>

    <Section title="Supply" sub="Washers, last 30 days.">
      <div className="grid" style={{ '--min': '190px', '--g': '12px' }}>
        <Stat id="sup-active" big={active.length} label="Active washers" sub={`of ${sup.length} approved · did at least one job`} />
        <Stat id="sup-jobs" big={active.length ? (active.reduce((a, x) => a + x.jobs, 0) / active.length).toFixed(1) : '0'} label="Jobs per active washer" />
        <Stat id="sup-earn" big={usd(active.length ? Math.round(active.reduce((a, x) => a + x.earned, 0) / active.length) : 0)} label="Earnings per active washer" sub="payouts and tips" />
        <Stat id="sup-accept" big={pct(sup.reduce((a, x) => a + x.yes, 0), sup.reduce((a, x) => a + x.sent, 0)) + '%'} label="Offers accepted" sub={`${sup.reduce((a, x) => a + x.yes, 0)} of ${sup.reduce((a, x) => a + x.sent, 0)} offers sent (sample)`} />
      </div>
      <div className="card scrollx" style={{ padding: 0 }}><table className="t tp-t" id="met-supply"><thead><tr><th>Washer</th><th className="r">Jobs</th><th className="r">Earned</th><th className="r">Offers accepted</th><th>Note</th></tr></thead>
        <tbody>{sup.sort((a, b) => b.jobs - a.jobs).map((x) => <tr key={x.w.id} data-w={x.w.id}><td><b>{x.w.name}</b><span className="muted small"> · {x.w.kind}</span></td><td className="num r">{x.jobs}</td><td className="num r">{usd(x.earned)}</td><td className="num r">{x.sent ? `${pct(x.yes, x.sent)}% · ${x.yes} of ${x.sent}` : '—'}</td>
          {/* E-31.6 (Later): a washer with no job in the month */}
          <td>{x.jobs === 0 && !pilotOnly(s) ? <span className="row" style={{ '--g': '6px' }}><Badge tone="warn">No job this month</Badge><P2Tag later /></span> : null}</td></tr>)}</tbody></table></div>
      {idle.length > 0 && <Phase2 later tag={false}><span className="small" id="met-idle"><b>{idle.length} of {sup.length} washers had no job this month.</b> Hold new approvals in their areas until the washers already here have work.</span></Phase2>}</Section>

    <Section title="Sources and areas" sub="Where customers came from, and ZIP codes outside the service area that asked for a wash.">
      <div className="grid" style={{ '--min': '320px', '--g': '12px' }}>
        <div className="card scrollx" style={{ padding: 0 }}><table className="t tp-t" id="met-sources"><thead><tr><th>How they heard about us</th><th className="r">Customers</th><th className="r">Share</th></tr></thead>
          <tbody>{SOURCES.map(([l, n]) => <tr key={l}><td>{l}</td><td className="num r">{n}</td><td className="num r">{pct(n, srcTotal)}%</td></tr>)}</tbody></table></div>
        <div className="card scrollx" style={{ padding: 0 }}><table className="t tp-t" id="met-zips"><thead><tr><th>Out-of-area ZIP code</th><th className="r">Requests</th><th>Next step</th></tr></thead>
          <tbody>{zipRows.map((z, k) => <tr key={z.z} data-zip={z.z}><td><b>{z.z}</b>{z.a && <span className="muted small"> · {z.a}</span>}</td><td className="num r">{z.n}</td><td>{k === 0 ? <Badge tone="info">Most asked</Badge> : <span className="muted small">On the waitlist</span>}</td></tr>)}</tbody></table></div>
      </div>
      <span className="row wrap"><SampleNote>Asked once in the booking chat (“How did you hear about us?”). Sample counts.</SampleNote><A to="t-setup" className="btn sm ghost">Service area in Setup</A></span></Section>
  <CsvSheet /></Page>
}

/* ───────────── Action log ───────────── */
const LOG_SAMPLE = [
  { at: 4, who: 'Selen (founder)', rec: 'Setup', ref: 'Rules', type: 'Setting change', what: 'Late washer credit, USD', old: '5', nw: '10', why: 'Decision of Dec 14' },
  { at: 6, who: 'Selen (founder)', rec: 'Setup', ref: 'Service area', type: 'Setting change', what: 'Service area', old: '7 ZIP codes', nw: '8 ZIP codes (94065 added)', why: 'Redwood Shores requests' },
  { at: 6, who: 'Alex (team)', rec: 'Request', ref: 'r1028', type: 'Assignment', what: 'Washer', old: 'Nobody', nw: 'Maria Lopez', why: 'Suggested washer' },
  { at: 14, who: 'Jordan Lee (team)', rec: 'Payout', ref: 'p0', type: 'Payout change', what: 'Payout for Marco Diaz', old: '$160', nw: '$164', why: 'Tip added late' },
  { at: 16, who: 'Alex (team)', rec: 'Customer', ref: 'Noah Kim', type: 'Credit', what: 'Credit balance', old: '$0', nw: '$10', why: 'Late washer' },
  { at: 18, who: 'Selen (founder)', rec: 'Request', ref: 'r1031', type: 'Refund', what: 'Refunded amount', old: '$0', nw: '$15', why: 'Wheels were missed' },
  { at: 21, who: 'Selen (founder)', rec: 'Washer', ref: 'Dev Kapoor', type: 'Washer status', what: 'Level', old: 'Applicant', nw: 'Level 1, approved', why: 'Documents and kit checked' },
  { at: 23, who: 'Jordan Lee (team)', rec: 'Customer', ref: 'Olivia Park', type: 'Profile change', what: 'Phone number', old: '(650) 555-0107', nw: '(650) 555-0170', why: 'Customer asked by phone, identity checked' },
]
const typeOf = (l) => /refund/i.test(l) ? 'Refund' : /credit/i.test(l) ? 'Credit' : /payout/i.test(l) ? 'Payout change' : /offer|raised/i.test(l) ? 'Offer change' : /assign/i.test(l) ? 'Assignment' : /cancel/i.test(l) ? 'Cancellation' : 'Other'
const LOG_DATES = [['all', 'All dates'], ['1', 'Today'], ['7', 'Last 7 days'], ['30', 'Last 30 days']]
function useLog() {
  const { s } = useStore(), rows = []
  /* what team members did on requests: lines the panel stamped with "by <person>" */
  s.requests.forEach((r) => (r.log || []).forEach((l, k) => { const m = / · by (.+)$/.exec(l[0]); if (!m) return
    const text = l[0].replace(/ · by .+$/, ''), why = (/ · reason: (.+)$/.exec(text) || [])[1] || '', what = text.replace(/ · reason: .+$/, ''), ft = /from (\$[\d.]+) to (\$[\d.]+)/.exec(what)
    rows.push({ id: r.id + '-' + k, t: l[1] === 'Just now' ? Date.now() - k : Date.parse(l[1] + ' 2026') || jobTime(r), when: l[1], who: m[1], rec: /payout/i.test(what) ? 'Payout' : 'Request', ref: r.id, type: typeOf(what), what: ft ? what.replace(/ changed from .+$| from \$.+$/, '') : what, old: ft ? ft[1] : '', nw: ft ? ft[2] : '', why }) }))
  /* E-24.13: closed team accounts */
  ;(s.teamMembers || []).filter((m) => m.closed).forEach((m) => rows.push({ id: 'tm-' + m.id, t: Date.parse(m.closed + ', 2026') || Date.now(), when: m.closed, who: 'Alex (team)', rec: 'Team member', ref: m.name, type: 'Account', what: 'Panel access', old: `${m.role}, active`, nw: 'Closed', why: m.closedWhy || '' }))
  LOG_SAMPLE.forEach((x, k) => rows.push({ ...x, id: 'ls' + k, t: Date.now() - x.at * D - 36e5, when: day(Date.now() - x.at * D), sample: true }))
  return rows.sort((a, b) => b.t - a.t)
}
const Pick = ({ id, label, value, onChange, options }) => <label className="tp-pick"><span className="eyebrow">{label}</span><select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option> })}</select></label>

export function TeamLog() {
  const { s } = useStore(), [who, setWho] = useState('all'), [date, setDate] = useState('all'), [rec, setRec] = useState('all'), [type, setType] = useState('all')
  const rows = useLog()
  if (pilotOnly(s)) return <NotInPilot title="Action log" id="log-off" />
  const uniq = (f) => [...new Set(rows.map(f))].sort()
  const list = rows.filter((x) => (who === 'all' || x.who === who) && (rec === 'all' || x.rec === rec) && (type === 'all' || x.type === type) && (date === 'all' || Date.now() - x.t <= Number(date) * D))
  const filtered = who !== 'all' || date !== 'all' || rec !== 'all' || type !== 'all'
  const clear = () => { setWho('all'); setDate('all'); setRec('all'); setType('all') }
  return <Page w="1180px" title={<>Action log <P2Tag /></>} sub="Every change a team member made, with the value before and after. Rows are never edited or deleted. Sample data.">
    <div className="card tp-filters" id="log-filters">
      <Pick id="log-who" label="Person" value={who} onChange={setWho} options={[['all', 'Everyone'], ...uniq((x) => x.who)]} />
      <Pick id="log-date" label="Date" value={date} onChange={setDate} options={LOG_DATES} />
      <Pick id="log-rec" label="Record" value={rec} onChange={setRec} options={[['all', 'All records'], ...uniq((x) => x.rec)]} />
      <Pick id="log-type" label="Action type" value={type} onChange={setType} options={[['all', 'All actions'], ...uniq((x) => x.type)]} />
      <span className="tp-count"><b id="log-count">{list.length}</b><span className="muted small"> of {rows.length} rows</span>{filtered && <button type="button" className="btn sm ghost" id="log-clear" onClick={clear}>Clear filters</button>}</span>
    </div>
    {list.length ? <div className="card scrollx" style={{ padding: 0 }}><table className="t tp-t" id="log-table"><thead><tr><th>When</th><th>Person</th><th>Record</th><th>Action</th><th>Old value</th><th>New value</th><th>Reason</th></tr></thead>
      <tbody>{list.map((x) => <tr key={x.id} data-log={x.id}><td className="nowrap">{x.when}</td><td>{x.who}</td>
        <td><span className="muted xs" style={{ display: 'block' }}>{x.rec}</span>{/^r\d+$/.test(x.ref) && s.requests.some((r) => r.id === x.ref) ? <A to={'t-req-' + x.ref}><b>{x.ref}</b></A> : <b>{x.ref}</b>}</td>
        <td><Badge>{x.type}</Badge><span className="small" style={{ display: 'block', marginTop: 4 }}>{x.what}</span></td>
        <td className="tp-old">{x.old || <span className="muted">—</span>}</td><td className="tp-new">{x.nw || <span className="muted">—</span>}</td>
        <td className="small">{x.why || <span className="muted">—</span>}{x.sample && <span className="muted xs" style={{ display: 'block' }}>sample row</span>}</td></tr>)}</tbody></table></div>
      : <Empty title="No actions match these filters" sub="Change or clear the filters."><button type="button" className="btn sm line" onClick={clear}>Clear filters</button></Empty>}
    <SampleNote>Closing a team member’s account keeps their rows. A row with no old or new value is an action with nothing to compare, such as a retried payout.</SampleNote>
  </Page>
}

/* ───────────── Team sign-in (E-1.9, Phase 1) ───────────── */
const TEAM = [{ id: 't2', name: 'Alex', email: 'alex@washcarts.example', role: 'Founder' }, { id: 't1', name: 'Selen', email: 'selen@washcarts.example', role: 'Founder' }, { id: 't3', name: 'Jordan Lee', email: 'jordan@washcarts.example', role: 'Team' }]
export function TeamSignIn() {
  const { s, toast } = useStore(), [pick, setPick] = useState(false), [err, setErr] = useState('')
  /* the same sample people as Setup > Team access; a closed account cannot sign in */
  const list = (s.teamMembers && s.teamMembers.length ? s.teamMembers : TEAM).filter((m) => !m.invited)
  const enter = (m) => { setPick(false); if (m.closed) return setErr(`${m.email} was closed on ${m.closed}. Ask the founder if you still need access.`); if (!m.id) return setErr(`${m.email} is not on the team list. Sign in with your company account, or ask the founder to add you.`); setErr(''); toast(`Signed in as ${m.name}`); go('t-home') }
  return <Page narrow>
    <div className="card stack tp-signin" id="t-signin" style={{ '--g': '14px' }}>
      <Logo /><div><span className="eyebrow">Team panel</span><h1 className="h1" style={{ marginTop: 4 }}>Sign in</h1></div>
      <span className="muted">The panel opens only for team members. Use your company account: there is no separate password to remember.</span>
      {err && <div className="banner bad" id="signin-err" role="alert"><AlertTriangle size={18} /><span>{err}</span></div>}
      <NetGuard id="net-line"><Btn icon={LogIn} id="signin-go" onClick={() => { setErr(''); setPick(true) }}>Sign in with your company account</Btn></NetGuard>
      <span className="muted xs">You stay signed in on this device until you sign out. Sample screen: nothing is sent.</span>
    </div>
    <div className="card flat stack" id="signin-roles" style={{ '--g': '8px' }}><span className="eyebrow">Two roles</span>
      <div className="list"><Row title="Founder" sub="Opens every page, including Setup (areas, prices and rules) and team members’ accounts." /><Row title="Team" sub="Opens Today, Requests, Dispatch, Messages, Payouts, Washers, Applications and Issues. Setup can be read, not changed." /></div></div>
    <span className="muted small" style={{ textAlign: 'center' }}>Not on the team? <A to="home">Go to washcarts</A> · Washers sign in <A to="signin">here</A></span>
    <Sheet open={pick} onClose={() => setPick(false)} title="Choose an account"><span className="muted small">Sample of the company sign-in. Pick who you are.</span>
      <div className="list" id="signin-accounts">{list.map((m) => <Row key={m.id} av={m.name} title={m.name} sub={m.email || m.role} onClick={() => enter(m)} right={m.closed ? <Badge>Closed</Badge> : <Badge tone={m.role === 'Founder' ? 'info' : ''}>{m.role}</Badge>} chev />)}
        <Row av="Pat Doe" title="Pat Doe" sub="pat@mail.example · a personal account" onClick={() => enter({ name: 'Pat Doe', email: 'pat@mail.example' })} right={<Badge>Not on the team</Badge>} chev /></div></Sheet>
  </Page>
}

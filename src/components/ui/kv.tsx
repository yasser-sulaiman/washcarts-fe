import { Fragment, type ReactNode } from 'react'

type KVRow = [ReactNode, ReactNode] | null | undefined

/* key/value definition list; rows without a value are skipped */
export function KV({ rows }: { rows: KVRow[] }) {
  return (
    <dl className="kv">
      {rows
        .filter((r): r is [ReactNode, ReactNode] => !!r && r[1] !== undefined && r[1] !== '')
        .map(([k, v]) => (
          <Fragment key={String(k)}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </Fragment>
        ))}
    </dl>
  )
}

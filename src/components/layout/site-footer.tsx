import { A } from '@/lib/router'
import { cssVars } from '@/lib/style'

/* footer of the public pages: the washer link lives here, not in the top menu (Selen, 17 Dec) */
export function SiteFoot() {
  return (
    <footer className="sitefoot">
      <div
        className="page row between wrap"
        style={cssVars({ '--w': '1352px', paddingBlock: '28px 34px' })}
      >
        <b className="foottag">Car care that fits your life.</b>
        <span className="row wrap muted small" style={cssVars({ '--g': '18px' })}>
          <span>A Let Wash company</span>
          <A to="be-a-washer">Be a Washer</A>
          <A to="help">Contact us</A>
          <A to="terms">Terms</A>
          <A to="privacy">Privacy</A>
        </span>
      </div>
    </footer>
  )
}

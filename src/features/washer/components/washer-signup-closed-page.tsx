import { Briefcase } from 'lucide-react'
import { Page } from '@/components/layout/page'
import { Btn, Empty } from '@/components/ui'

/* Washer sign-up is a phase 2 feature. Phase 1 washers are added directly in
 * the database (docs/sql/6_seed_washer_example.sql); this closes the old
 * prototype application / status / setup screens. */
export function WasherSignupClosedPage() {
  return (
    <Page narrow title="Be a Washer">
      <Empty
        icon={Briefcase}
        title="Washer sign-up opens in phase 2"
        sub="In the pilot, washers join through the WashCarts team. If you already have a washer account, sign in with your phone number."
      >
        <Btn to="signin">Sign in</Btn>
        <Btn kind="line" to="home">
          Back to home
        </Btn>
      </Empty>
    </Page>
  )
}

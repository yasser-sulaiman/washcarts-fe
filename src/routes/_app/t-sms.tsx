import { createFileRoute } from '@tanstack/react-router'
import { SmsTemplates } from '@/legacy/sms'

export const Route = createFileRoute('/_app/t-sms')({ component: SmsTemplatesRoute })

/* not migrated yet: the screen still lives in src/legacy */
function SmsTemplatesRoute() {
  return <SmsTemplates />
}

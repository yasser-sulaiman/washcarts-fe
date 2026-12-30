import { createFileRoute } from '@tanstack/react-router'
import { Settings } from '@/legacy/customer'
import { useTheme } from '@/lib/hooks/use-theme'

export const Route = createFileRoute('/_app/app-settings')({ component: SettingsRoute })

/* not migrated yet (src/legacy/customer.jsx): the theme comes from the app */
function SettingsRoute() {
  const [theme, setTheme] = useTheme()
  return <Settings theme={theme} setTheme={setTheme} />
}

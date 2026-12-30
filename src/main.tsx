import ReactDOM from 'react-dom/client'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { QueryProvider } from '@/app/providers/QueryProvider'
import { initI18n } from '@/i18n'
import { bindRouter } from '@/lib/router'
import { routeTree } from '@/routeTree.gen'
import '@/styles/index.css'

const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  scrollRestoration: true,
  notFoundMode: 'root',
})

bindRouter(router as unknown as Parameters<typeof bindRouter>[0])

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const rootElement = document.getElementById('root')!

void initI18n().then(() => {
  ReactDOM.createRoot(rootElement).render(
    <QueryProvider>
      <RouterProvider router={router} />
    </QueryProvider>,
  )
})

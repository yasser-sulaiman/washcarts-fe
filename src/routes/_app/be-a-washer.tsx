import { createFileRoute } from '@tanstack/react-router'
import { BeAWasherPage } from '@/features/home/components/be-a-washer-page'

export const Route = createFileRoute('/_app/be-a-washer')({ component: BeAWasherPage })

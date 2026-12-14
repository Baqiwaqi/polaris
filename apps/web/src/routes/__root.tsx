import { createRootRoute, Navigate } from '@tanstack/react-router'
import { AppLayout } from '#app/AppLayout.tsx'

export const Route = createRootRoute({
  component: AppLayout,
  notFoundComponent: () => <Navigate to="/map" replace />,
})

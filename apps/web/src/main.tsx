import { RouterProvider } from '@tanstack/react-router'
import { createRoot } from 'react-dom/client'
import { router } from '#app/router.ts'
import '#app/styles/globals.css'
import '#shared/controls.css'
import '#map/map.css'
import '#design/design.css'
import '#review/review.css'
import '#app/styles/layout.css'

createRoot(document.getElementById('root')!).render(<RouterProvider router={router} />)

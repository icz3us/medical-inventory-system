'use client'

import dynamic from 'next/dynamic'
import { Suspense } from 'react'

// Loading component
const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="text-center">
      <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <p className="text-slate-600">Loading dashboard...</p>
    </div>
  </div>
)

// Dynamic wrapper for dashboard components
export default function DynamicDashboard({ children }) {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <div suppressHydrationWarning={true}>
        {children}
      </div>
    </Suspense>
  )
}

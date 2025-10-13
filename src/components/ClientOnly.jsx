'use client'

import { useState, useEffect } from 'react'

export default function ClientOnly({ children, fallback = null }) {
  const [hasMounted, setHasMounted] = useState(false)

  useEffect(() => {
    // Add a small delay to ensure DOM is fully rendered
    const timer = setTimeout(() => {
      setHasMounted(true)
    }, 100)

    return () => clearTimeout(timer)
  }, [])

  if (!hasMounted) {
    return fallback
  }

  return (
    <div suppressHydrationWarning={true}>
      {children}
    </div>
  )
}

'use client'

import { useEffect } from 'react'

export default function HydrationFix() {
  useEffect(() => {
    // Clean up browser extension attributes that cause hydration mismatches
    const cleanupExtensionAttributes = () => {
      // Remove common extension attributes
      const extensionAttributes = [
        'cz-shortcut-listen',
        'data-new-gr-c-s-check-loaded',
        'data-gr-ext-installed',
        'spellcheck',
        'autocorrect',
        'autocapitalize'
      ]

      extensionAttributes.forEach(attr => {
        const elements = document.querySelectorAll(`[${attr}]`)
        elements.forEach(element => {
          element.removeAttribute(attr)
        })
      })

      // Remove any elements added by extensions
      const extensionElements = document.querySelectorAll('[data-extension]')
      extensionElements.forEach(element => {
        element.remove()
      })
    }

    // Run cleanup after a short delay to ensure extensions have loaded
    const timer = setTimeout(cleanupExtensionAttributes, 500)

    // Also run cleanup on DOM mutations
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'attributes') {
          const target = mutation.target
          if (target.nodeType === Node.ELEMENT_NODE) {
            // Check if the attribute change is from an extension
            const extensionAttributes = [
              'cz-shortcut-listen',
              'data-new-gr-c-s-check-loaded',
              'data-gr-ext-installed'
            ]
            
            extensionAttributes.forEach(attr => {
              if (target.hasAttribute(attr)) {
                target.removeAttribute(attr)
              }
            })
          }
        }
      })
    })

    observer.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ['cz-shortcut-listen', 'data-new-gr-c-s-check-loaded', 'data-gr-ext-installed']
    })

    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [])

  return null
}

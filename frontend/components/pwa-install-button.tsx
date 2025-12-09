"use client"

import { useEffect, useState } from "react"
import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export function PWAInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showButton, setShowButton] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [showIOSDialog, setShowIOSDialog] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)

  useEffect(() => {
    // Check if running as PWA
    const isInStandaloneMode = () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes('android-app://')

    setIsStandalone(isInStandaloneMode())

    // Check if iOS
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
    setIsIOS(iOS)

    // Listen for the beforeinstallprompt event (Android/Desktop)
    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault()
      e.stopPropagation()
      
      // Stash the event so it can be triggered later
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setShowButton(true)
      
      console.log("PWA install prompt available")
    }

    // Listen for successful app installation
    const handleAppInstalled = () => {
      console.log("PWA was installed successfully")
      setShowButton(false)
      setDeferredPrompt(null)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    window.addEventListener("appinstalled", handleAppInstalled)

    // For iOS, show button if not in standalone mode
    if (iOS && !isInStandaloneMode()) {
      setShowButton(true)
    }

    // For desktop browsers that support PWA, check if already installed
    if (!iOS && !isInStandaloneMode()) {
      // Check if related apps are installed (requires HTTPS)
      if ('getInstalledRelatedApps' in navigator) {
        (navigator as any).getInstalledRelatedApps().then((relatedApps: any[]) => {
          if (relatedApps.length === 0) {
            setShowButton(true)
          } else {
            console.log("PWA already installed")
          }
        }).catch(() => {
          // Fallback: show button if check fails
          setShowButton(true)
        })
      } else {
        setShowButton(true)
      }
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
      window.removeEventListener("appinstalled", handleAppInstalled)
    }
  }, [])

  const handleInstallClick = async () => {
    if (isIOS) {
      // Show iOS instructions dialog
      setShowIOSDialog(true)
      return
    }

    if (!deferredPrompt) {
      console.log("Install prompt not available")
      return
    }

    try {
      // Show the install prompt
      await deferredPrompt.prompt()

      // Wait for the user to respond to the prompt
      const { outcome } = await deferredPrompt.userChoice

      if (outcome === "accepted") {
        console.log("User accepted the install prompt")
        setShowButton(false)
        
        // Track installation (you can send analytics here)
        if (typeof window !== 'undefined' && (window as any).gtag) {
          (window as any).gtag('event', 'pwa_install', {
            event_category: 'engagement',
            event_label: 'PWA Installation'
          })
        }
      } else {
        console.log("User dismissed the install prompt")
      }

      // Clear the deferredPrompt for next time
      setDeferredPrompt(null)
    } catch (error) {
      console.error("Error during PWA installation:", error)
    }
  }

  // Don't show if already installed
  if (isStandalone || !showButton) return null

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              onClick={handleInstallClick}
              className="h-9 w-9"
            >
              <Download className="h-4 w-4" />
              <span className="sr-only">Install App</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Install App</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* iOS Instructions Dialog */}
      <Dialog open={showIOSDialog} onOpenChange={setShowIOSDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Install App
            </DialogTitle>
            <DialogDescription>
              Add this app to your Home Screen for quick access
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-3 text-sm">
              <p className="font-medium">Follow these steps:</p>
              <ol className="list-decimal list-inside space-y-2 ml-2">
                <li>
                  Tap the <span className="font-semibold">Share</span> button
                  <span className="ml-1 inline-block">
                    <svg className="inline h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                </li>
                <li>Scroll down and tap <span className="font-semibold">"Add to Home Screen"</span></li>
                <li>Tap <span className="font-semibold">"Add"</span> in the top right corner</li>
              </ol>
            </div>
            <div className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
              <p>✓ Faster loading times</p>
              <p>✓ Works offline</p>
              <p>✓ Full screen experience</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

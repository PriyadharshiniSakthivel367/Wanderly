import { useEffect, useState } from 'react'
import { Header } from './components/Header.jsx'
import { KeyboardNav } from './components/KeyboardNav.jsx'
import { MenuOverlay } from './components/MenuOverlay.jsx'
import { ProgressBar } from './components/ProgressBar.jsx'
import { ProgressRail } from './components/ProgressRail.jsx'
import { Toast } from './components/Toast.jsx'
import { TripPanel } from './components/TripPanel.jsx'
import { useLenis } from './hooks/useLenis.js'
import { ScrollTrigger } from './motion/register.js'
import { Banff } from './scenes/Banff.jsx'
import { Closing } from './scenes/Closing.jsx'
import { Kyoto } from './scenes/Kyoto.jsx'
import { MachuPicchu } from './scenes/MachuPicchu.jsx'
import { Maldives } from './scenes/Maldives.jsx'
import { Preloader } from './scenes/Preloader.jsx'
import { RouteMap } from './scenes/RouteMap.jsx'
import { Santorini } from './scenes/Santorini.jsx'
import { TajMahal } from './scenes/TajMahal.jsx'
import { useReduced } from './state/ui.js'
import { AuthModal } from './components/AuthModal.jsx'
import { loadSession } from './state/auth.js'

export default function App() {
  const [booted, setBooted] = useState(false)
  const reduced = useReduced()
  useLenis(booted && !reduced)

    useEffect(() => {
    loadSession()
  }, [])

  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduce' : document.documentElement.dataset.motion || 'full'
    const id = requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => cancelAnimationFrame(id)
  }, [booted, reduced])

  return (
    <>
      <a className="skip" href="#journey">Skip to journey</a>
      <ProgressBar />
      <Header />
      <ProgressRail />
      <MenuOverlay />
      <TripPanel />
      <Toast />
      <AuthModal />
      <KeyboardNav />
      <main id="journey" tabIndex={-1}>
        <TajMahal />
        <Santorini />
        <Kyoto />
        <Banff />
        <MachuPicchu />
        <Maldives />
        <RouteMap />
        <Closing />
      </main>
      {booted ? null : <Preloader onDone={() => setBooted(true)} />}
    </>
  )
}
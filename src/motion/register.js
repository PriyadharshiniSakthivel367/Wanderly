import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CustomEase } from 'gsap/CustomEase'
import { useGSAP } from '@gsap/react'

let ready = false

export function registerMotion() {
  if (ready) return
  gsap.registerPlugin(ScrollTrigger, CustomEase, useGSAP)
  try {
    CustomEase.create('cinema', '0.16,1,0.3,1')
  } catch {
    /* already registered */
  }
  try {
    CustomEase.create('dolly', '0.65,0,0.35,1')
  } catch {
    /* already registered */
  }
  ScrollTrigger.config({ ignoreMobileResize: true })
  window.__ScrollTrigger = ScrollTrigger
  ready = true
}

export { gsap, ScrollTrigger }

import { useEffect } from 'react'
import { bindChapterKeys } from '../lib/scroll.js'

export function KeyboardNav() {
  useEffect(() => bindChapterKeys(), [])
  return null
}

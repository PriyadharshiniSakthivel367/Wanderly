import { createRoot } from 'react-dom/client'
import { registerMotion } from './motion/register.js'
import App from './App.jsx'
import 'lenis/dist/lenis.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource/outfit/200.css'
import '@fontsource/outfit/300.css'
import '@fontsource/outfit/400.css'
import '@fontsource/outfit/500.css'
import '@fontsource/shippori-mincho/500.css'
import './styles/global.css'

registerMotion()

const canvas = document.createElement('canvas')
canvas.width = 128
canvas.height = 128
const context = canvas.getContext('2d')
const image = context.createImageData(128, 128)
for (let i = 0; i < image.data.length; i += 4) {
  const tone = 200 + Math.random() * 55
  image.data[i] = tone
  image.data[i + 1] = tone
  image.data[i + 2] = tone
  image.data[i + 3] = 255
}
context.putImageData(image, 0, 0)
document.documentElement.style.setProperty('--grain', `url("${canvas.toDataURL()}")`)

createRoot(document.getElementById('app')).render(<App />)

window.addEventListener('load', () => {
  window.__ScrollTrigger?.refresh()
})

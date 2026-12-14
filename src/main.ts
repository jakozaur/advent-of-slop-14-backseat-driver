import './style.css'
import { Sound } from './audio'
import type { Drive } from './drive'

const el = (id: string) => document.getElementById(id)!
const panel = el('panel') as HTMLDialogElement
const audio = new Sound()
let drive: Drive | undefined
let mode: 'home' | 'loading' | 'playing' | 'paused' | 'over' = 'home'
let withMic = false
let request = 0
let frame = 0
let lastTime = 0

function show(heading: string, body: string, ...choices: [string, () => void][]) {
  el('heading').textContent = heading
  el('copy').innerHTML = body
  const options = el('options')
  options.replaceChildren()
  choices.forEach(([text, action], i) => {
    const button = document.createElement('button')
    button.className = i === 0 ? 'primary' : 'secondary'
    button.textContent = text
    button.onclick = () => {
      panel.close()
      action()
    }
    options.append(button)
  })
  if (!panel.open) panel.showModal()
  options.querySelector('button')?.focus()
}

function home() {
  request++
  mode = 'home'
  audio.stop()
  el('game').hidden = true
  el('home').hidden = false
  panel.close()
}
el('help').onclick = () =>
  show(
    'How to play',
    '<p>Your San Francisco robotaxi drives itself. It has a blind spot for just about everything.</p>' +
      '<p><b>Shout when you see a red !</b> Any loud sound works. You can also press <b>Space</b> or tap the brake button.</p>' +
      '<p>False alarms slow you down and reset your tip streak. Earn $10 per drop-off and keep going as the weather gets worse. One crash ends the ride.</p>' +
      '<small>Mic volume is measured on this device. No recordings or speech recognition.</small>',
    ['Got it', home],
  )

el('sound').onclick = () => {
  audio.muted = !audio.muted
  el('sound').classList.toggle('muted', audio.muted)
  el('sound').setAttribute('aria-label', audio.muted ? 'Enable sounds' : 'Mute sounds')
  if (!audio.muted) {
    audio.unlock()
    audio.play('save')
  }
}

async function start(mic: boolean) {
  const id = ++request
  mode = 'loading'
  withMic = mic
  audio.unlock()
  show(
    mic ? 'Mic check' : 'Buckle up',
    mic
      ? 'Allow microphone access, then stay quiet for a second. Only volume is measured, right here on your device.'
      : 'Getting the taxi ready…',
    ...(mic ? [['Play without mic', () => start(false)] as [string, () => void]] : []),
    ['Cancel', home],
  )
  if (mic) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { autoGainControl: false, echoCancellation: true, noiseSuppression: true },
      })
      if (request !== id) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      audio.attach(stream)
    } catch {
      if (request !== id) return
      audio.stop()
      show(
        'Mic unavailable',
        'Check your browser’s microphone permission or use Space and the on-screen brake.',
        ['Play without mic', () => start(false)],
        ['Back', home],
      )
      return
    }
  } else audio.stop()
  try {
    const { Drive } = await import('./drive')
    if (request !== id) return
    drive ??= new Drive((kind) => audio.play(kind))
    el('home').hidden = true
    el('game').hidden = false
    drive.reset(mic)
  } catch (error) {
    console.error(error)
    audio.stop()
    show(
      'Taxi unavailable',
      'The 3D street couldn’t load. Check your connection and enable WebGL 2, then try again.',
      ['Back', home],
    )
    return
  }
  resume()
  if (document.hidden) pause()
}

function finish() {
  const ride = drive!
  mode = 'over'
  audio.stop()
  const distance = Math.floor(ride.distance)
  let best = distance
  try {
    best = Math.max(distance, Number(localStorage.getItem('backseat-best')) || 0)
    localStorage.setItem('backseat-best', String(best))
  } catch {
    /* Private browsing may disable storage. */
  }
  const excuses = {
    Dog: '“I thought the corgi was a speed bump.”',
    Cat: '“That cat had the right of way. All nine times.”',
    Pedestrian: '“Updating my definition of sidewalk.”',
    Waymo: '“We both said you go first.”',
    Zoox: '“I couldn’t tell which end was the front.”',
    Cyclist: '“Recalculating the bike lane.”',
    'Wheelie bin': '“Trash day was yesterday!”',
  }
  show(
    'Ride over',
    '<p>' +
      excuses[ride.crash!] +
      '</p><p><b>' +
      distance +
      ' m &nbsp; · &nbsp; $' +
      ride.tips +
      ' earned</b><br>' +
      ride.saves +
      ' saved crossings &nbsp; · &nbsp; Best ' +
      best +
      ' m</p>',
    ['Ride again', () => start(withMic)],
    ['Main menu', home],
  )
}
function update(now: number) {
  if (mode !== 'playing' || !drive) return
  const dt = Math.max(0, Math.min(0.065, (now - lastTime) / 1000))
  lastTime = now
  if (withMic && !audio.available) {
    pause()
    return
  }
  if (audio.sample(dt)) drive.brake()
  el('meter').style.width = audio.level * 100 + '%'
  drive.tick(dt)
  if (drive.crash) {
    mode = 'over'
    audio.stop()
    setTimeout(finish, 580)
  } else frame = requestAnimationFrame(update)
}
function resume() {
  panel.close()
  audio.enable(true)
  mode = 'playing'
  lastTime = performance.now()
  frame = requestAnimationFrame(update)
}
function pause() {
  if (mode !== 'playing') return
  mode = 'paused'
  cancelAnimationFrame(frame)
  audio.enable(false)
  if (withMic && !audio.available) {
    withMic = false
    audio.stop()
    drive!.useButton()
    show(
      'Mic disconnected',
      'Use Space or tap to brake for the rest of this ride.',
      ['Continue', resume],
      ['Main menu', home],
    )
  } else show('Ride paused', 'Your taxi is double-parked.', ['Resume', resume], ['Main menu', home])
}
el('start').onclick = () => start(true)
el('quiet').onclick = () => start(false)
el('brake').onclick = () => {
  if (mode === 'playing') drive!.brake()
}
el('pause').onclick = pause
panel.oncancel = (e) => {
  e.preventDefault()
  if (mode === 'paused') resume()
  else home()
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && mode === 'playing') {
    e.preventDefault()
    if (!e.repeat) drive!.brake()
  } else if (e.key === 'Escape' && mode === 'playing') {
    e.preventDefault()
    pause()
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
window.addEventListener('pagehide', () => audio.stop())

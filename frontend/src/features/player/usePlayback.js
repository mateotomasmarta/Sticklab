import { useEffect, useRef, useState } from 'react'
import { usePlayerSettings } from './playerSettings'

/**
 * Reloj del reproductor: el segundo de la animación que se ve y si está reproduciendo.
 * Avanza con requestAnimationFrame a la velocidad elegida. Al llegar al final vuelve a empezar
 * si está "Repetir en bucle"; si no, se frena en el último cuadro.
 * Devuelve { time, playing, play, pause, toggle, seek }.
 */
export function usePlayback(duration) {
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const timeRef = useRef(0)

  function seek(next) {
    const clamped = Math.min(Math.max(next, 0), duration)
    timeRef.current = clamped
    setTime(clamped)
  }

  function play() {
    if (duration <= 0) return
    // Terminado: empieza de nuevo.
    if (timeRef.current >= duration) seek(0)
    setPlaying(true)
  }

  function pause() {
    setPlaying(false)
  }

  useEffect(() => {
    if (!playing) return
    let request
    let last = performance.now()
    const tick = (now) => {
      const { speed, loop } = usePlayerSettings.getState()
      let next = timeRef.current + ((now - last) / 1000) * speed
      last = now
      if (next >= duration) {
        if (loop && duration > 0) next %= duration
        else {
          timeRef.current = duration
          setTime(duration)
          setPlaying(false)
          return
        }
      }
      timeRef.current = next
      setTime(next)
      request = requestAnimationFrame(tick)
    }
    request = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(request)
  }, [playing, duration])

  return {
    time,
    playing,
    play,
    pause,
    toggle: () => (playing ? pause() : play()),
    seek,
  }
}

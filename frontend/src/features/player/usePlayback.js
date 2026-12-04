import { useEffect, useRef, useState } from 'react'
import { usePlayerSettings } from './playerSettings'

/**
 * Reloj del reproductor: el segundo de la animación que se ve y si está reproduciendo.
 * Avanza con requestAnimationFrame a la velocidad elegida. Al llegar al final vuelve a empezar
 * si está "Repetir en bucle"; si no, se frena en el último cuadro.
 * `playRange(from, to)` reproduce solo ese tramo y se frena en `to` (sin bucle): lo usa
 * "Ver movimiento" del modo paso a paso.
 * Devuelve { time, playing, play, playRange, pause, toggle, seek }.
 */
export function usePlayback(duration) {
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const timeRef = useRef(0)
  /** Dónde frenar (playRange), o null para seguir hasta el final. */
  const stopAtRef = useRef(null)

  function seek(next) {
    const clamped = Math.min(Math.max(next, 0), duration)
    timeRef.current = clamped
    setTime(clamped)
  }

  function play() {
    if (duration <= 0) return
    stopAtRef.current = null
    // Terminado: empieza de nuevo.
    if (timeRef.current >= duration) seek(0)
    setPlaying(true)
  }

  function playRange(from, to) {
    if (to <= from) return
    seek(from)
    stopAtRef.current = to
    setPlaying(true)
  }

  function pause() {
    stopAtRef.current = null
    setPlaying(false)
  }

  useEffect(() => {
    if (!playing) return
    let request
    let last = performance.now()
    const stop = (at) => {
      timeRef.current = at
      setTime(at)
      stopAtRef.current = null
      setPlaying(false)
    }
    const tick = (now) => {
      const { speed, loop } = usePlayerSettings.getState()
      let next = timeRef.current + ((now - last) / 1000) * speed
      last = now
      const stopAt = stopAtRef.current
      if (stopAt !== null && next >= stopAt) return stop(stopAt)
      if (next >= duration) {
        if (loop && stopAt === null && duration > 0) next %= duration
        else return stop(duration)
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
    playRange,
    pause,
    toggle: () => (playing ? pause() : play()),
    seek,
  }
}

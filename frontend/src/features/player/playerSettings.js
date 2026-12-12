import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SPEEDS } from '../editor/animation'

/**
 * Ajustes del reproductor que se recuerdan en el navegador (localStorage `sticklab-player`):
 * velocidad (0.5x a 2x), repetir en bucle y el modo sol (pizarra clara para la cancha).
 * El próximo ejercicio arranca igual.
 */
export const usePlayerSettings = create(
  persist(
    (set) => ({
      speed: 1,
      loop: false,
      sun: false,
      setSpeed: (speed) => set({ speed: SPEEDS.includes(speed) ? speed : 1 }),
      toggleLoop: () => set((state) => ({ loop: !state.loop })),
      toggleSun: () => set((state) => ({ sun: !state.sun })),
    }),
    {
      name: 'sticklab-player',
      partialize: ({ speed, loop, sun }) => ({ speed, loop, sun }),
    },
  ),
)

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SPEEDS } from '../editor/animation'

/**
 * Ajustes del reproductor que se recuerdan en el navegador (localStorage `sticklab-player`):
 * velocidad (0.5x a 2x) y repetir en bucle. El próximo ejercicio arranca igual.
 */
export const usePlayerSettings = create(
  persist(
    (set) => ({
      speed: 1,
      loop: false,
      setSpeed: (speed) => set({ speed: SPEEDS.includes(speed) ? speed : 1 }),
      toggleLoop: () => set((state) => ({ loop: !state.loop })),
    }),
    {
      name: 'sticklab-player',
      partialize: ({ speed, loop }) => ({ speed, loop }),
    },
  ),
)

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type Preferences = {
  discoveries: string[]
  discover: (id: string) => void
  sound: boolean
  theme: number
  toggle: () => void
  setTheme: (theme: number) => void
}
export const usePrefs = create<Preferences>()(
  persist(
    (set) => ({
      discoveries: [],
      discover: (id) => set((state) => ({ discoveries: [...new Set([...state.discoveries, id])] })),
      theme: 0,
      sound: false,
      setTheme: (theme) => set({ theme }),
      toggle: () => {
        set((state) => ({ sound: !state.sound }))
        chime(523)
      },
    }),
    { name: 'drazail:preferences' },
  ),
)

let audio: AudioContext | undefined
export function chime(hz = 440, wave: OscillatorType = 'sine') {
  if (!usePrefs.getState().sound || !window.AudioContext) return
  const ctx = (audio ??= new AudioContext())
  const tone = ctx.createOscillator()
  const gain = ctx.createGain()
  tone.type = wave
  tone.frequency.value = hz
  gain.gain.setValueAtTime(wave === 'square' ? 0.022 : 0.055, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.21)
  tone.connect(gain).connect(ctx.destination)
  tone.start()
  tone.stop(ctx.currentTime + 0.22)
}

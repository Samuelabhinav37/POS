// Look of this device: a kitchen tablet can be dark while the counter is light
export type Mode = 'auto' | 'light' | 'dark' | 'day'
const system = matchMedia('(prefers-color-scheme: dark)')
export const getMode = () => (['light', 'dark', 'day'] as Mode[]).find((m) => m === localStorage.getItem('mode')) ?? 'auto'
export function applyMode() {
  const m = getMode(), root = document.documentElement
  root.dataset.mode = m === 'auto' ? (system.matches ? 'dark' : 'light') : m
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--page').trim())
}
export const setMode = (m: Mode) => { localStorage.setItem('mode', m); applyMode() }
system.addEventListener('change', applyMode)

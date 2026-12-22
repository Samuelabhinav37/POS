// English text is the key, so a language file can be added later without touching the screens.
export const t = (key: string, vars: Record<string, string | number> = {}) =>
  key.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))

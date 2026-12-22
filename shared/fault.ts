// Something that broke, as it is told to the server and emailed. It says where in the code, never what was sold or to whom.
export type Fault = { text: string; at: string[]; version?: string; device?: string; shop?: string }

// Messages can quote what they broke on. What is quoted goes, and numbers, except a status like 404; what the code itself was reading stays.
export function clean(text: string): string {
  const code = /\((?:reading|setting|evaluating) '[^']*'\)/.exec(text)?.[0] ?? ''
  return `${text.replace(code, '')
    .replace(/search for .* in .*/s, '…')
    .replace(/["'`“‘].*["'`”’]/s, '…')
    .replace(/https?:\S+|\S+@\S+/g, '…')
    .replace(/\d+(?:[.,:]\d+)*/g, (n) => (/^[1-5]\d\d$/.test(n) ? n : '#'))} ${code}`.replace(/\s+/g, ' ').trim().slice(0, 200)
}

// file.js:line:column, nearest first. The first line of a stack is the message, so nothing else of it is taken.
export const PLACE = /^[\w.-]{1,80}\.[jt]sx?:\d{1,7}:\d{1,7}$/
export const placesOf = (stack = '') => [...stack.matchAll(/([\w.-]+\.[jt]sx?)(?:\?[^:\s]*)?:(\d+):(\d+)/g)].map((m) => `${m[1]}:${m[2]}:${m[3]}`).filter((p) => PLACE.test(p)).slice(0, 6)

export const faultOf = (e: unknown): Fault => {
  const { name = 'Error', message = '', stack } = (e && typeof e === 'object' ? e : { message: String(e) }) as Partial<Error>
  return { text: clean(`${name}: ${message}`), at: placesOf(stack) }
}

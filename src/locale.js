// Only the interface language is a device preference. City names belong to saves.
const key = 'cityscale-language'
function preferred() {
  if (typeof window === 'undefined') return 'ja'
  try {
    const prior = localStorage.getItem(key)
    if (prior === 'en' || prior === 'ja') return prior
  } catch {}
  return navigator.language?.toLowerCase().startsWith('ja') ? 'ja' : 'en'
}
export let lang = preferred()
export function language(value) {
  if (value !== 'ja' && value !== 'en') return
  lang = value
  if (typeof document !== 'undefined') document.documentElement.lang = value
  if (typeof window !== 'undefined')
    try {
      localStorage.setItem(key, value)
    } catch {}
}
if (typeof document !== 'undefined') document.documentElement.lang = lang
export const translator = (messages) => (source) => (lang === 'ja' ? source : (messages[source] ?? source))

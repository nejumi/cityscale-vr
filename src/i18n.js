import en from './en.json' with { type: 'json' }
import { translator, lang } from './locale.js'
export { lang }
export const tr = translator(en)

// One simulation unit is 10,000 yen. Scale only the displayed amount.
export function cash(value, signed = false) {
  const sign = signed && value > 0 ? '+' : value < 0 ? '-' : ''
  const n = Math.abs(value)
  if (lang === 'ja') return sign + n.toLocaleString('ja-JP') + '万'
  const amount = n === 0 ? '0' : n < 100 ? n * 10 + 'k' : n < 100000 ? n / 100 + 'M' : n / 100000 + 'B'
  return sign + '¥' + amount
}
export const yen = (n) => (lang === 'en' ? '¥' + n : n + '円')
export const otherLanguage = () => (lang === 'ja' ? 'English' : '日本語')

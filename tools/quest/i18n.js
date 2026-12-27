import en from './en.json' with { type: 'json' }
import { translator, lang } from '../../src/locale.js'
export { lang }
export const tr = translator(en)

import { assess, tick } from './sim.js'
import { arrivalRoutes, festivalDate, programs, turnout, untilBooking } from './harbor-fest.js'

// Run to opening, once per date. Each crowd size can use the same simulated
// month because underwriting a display has no impact on service or growth.
export function projectFestival(c, summer = false) {
  const copy = structuredClone(c)
  const date = copy.festival?.booking?.date ?? festivalDate(c, summer)
  let s = assess(copy)
  let low = copy.money
  if (!Number.isInteger(date) || date < copy.m || date > copy.m + 13) throw Error('Invalid opening date')
  while (copy.m < date) {
    s = tick(copy, s)
    low = Math.min(low, copy.money)
  }
  const route = arrivalRoutes(copy, s)
  const reports = programs.map((_, i) => turnout(copy, s, i, route))
  tick(copy, s)
  const balance = copy.money - (s.event?.sales || 0)
  return { date, low, month: c.m, wait: untilBooking(c, date), reports, balance }
}

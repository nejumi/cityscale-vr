// Monthly gameplay units. A coastal wind farm includes the turbines,
// its own substation and a store that can discharge up to 80 per month.
export const plants = {
  thermal: { cost: 0, capacity: 380, upkeep: 85, emissions: 1 },
  compact: { cost: 970, capacity: 535, upkeep: 114, emissions: 0.31 },
  wind: { cost: 1630, capacity: 0, upkeep: 39, emissions: 0 }
}
export const windSeason = [386, 371, 395, 356, 323, 265, 252, 271, 326, 346, 374, 398]
export const storage = 156
export const flow = 80
export const plantType = (site) => site.generator ?? 'thermal'
export function emission(site) {
  return (0.41 + site.l * 0.06) * (site.t === 'power' ? plants[plantType(site)].emissions : 1)
}
export function plantExpense(site) {
  return plants[plantType(site)].upkeep - plants.thermal.upkeep
}
export function dispatch(sites, month, demand) {
  let steady = 0,
    stored = 0,
    turbines = 0,
    efficient = 0
  const windPlants = []
  for (const a of sites) {
    const type = plantType(a)
    steady += plants[type].capacity
    if (type === 'compact') efficient++
    if (type === 'wind') {
      turbines++
      stored += a.charge || 0
      windPlants.push(a)
    }
  }
  const renewable = turbines * windSeason[month % 12]
  const output = steady + renewable
  const deficit = Math.max(0, demand - output)
  const surplus = Math.max(0, output - demand)
  const capacity = turbines * storage
  const released = Math.min(deficit, flow * turbines, stored)
  // Only renewable output enters storage. Part of each charge is lost.
  const incoming = Math.min(flow * turbines, renewable, surplus, Math.ceil((capacity - stored) / 0.9))
  const kept = Math.min(capacity - stored, Math.floor(incoming * 0.9))
  const after = stored - released + kept
  return {
    windPlants,
    turbines,
    efficient,
    conventional: sites.length - turbines - efficient,
    steady,
    renewable,
    output,
    stored,
    capacity,
    kept,
    released,
    after,
    shortage: deficit - released,
    supply: output + released,
    demand
  }
}

// Keep charge on the actual lots. A demolition removes the corresponding
// store. Isolated sites keep their own reserve until they reconnect.
export function finishPower(c, grid) {
  if (!grid.turbines) return
  const each = Math.floor(grid.after / grid.turbines)
  let rest = grid.after % grid.turbines
  for (const a of grid.windPlants) {
    const site = c.map[a.x + ',' + a.z]
    if (site?.generator === 'wind') site.charge = each + Number(rest-- > 0)
  }
}

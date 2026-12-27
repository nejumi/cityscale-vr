// A soft, delayed percussion effect from one reusable second of noise.
// Nothing is decoded or scheduled until the player opens the night view.
let context, noise, master
export function primeSalute() {
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') context.resume().catch(() => {})
    if (!noise) {
      noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    if (!master) {
      master = context.createGain()
      master.gain.value = 0.234
      master.connect(context.destination)
    }
  } catch {}
}
export function hush() {
  if (!master) return
  master.gain.setTargetAtTime(0, context.currentTime, 0.012)
  const old = master
  master = null
  setTimeout(() => old.disconnect(), 158)
}
export function salute(event) {
  if (!master || context.state !== 'running') return
  const t = context.currentTime
  const burst = (start, hz, level, decay) => {
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(hz, start)
    filter.frequency.exponentialRampToValueAtTime(hz * 0.29, start + decay)
    filter.Q.value = 2
    const a = context.createBufferSource()
    a.buffer = noise
    a.playbackRate.value = 0.837 + 0.027 * (event.seed % 9)
    const v = context.createGain()
    a.connect(filter).connect(v).connect(master)
    v.gain.setValueAtTime(0, start)
    v.gain.linearRampToValueAtTime(level, start + 0.008)
    v.gain.exponentialRampToValueAtTime(0.001, start + decay)
    a.start(start)
    a.stop(start + decay + 0.008)
  }
  burst(t, 348, 1.18, 0.851)
  burst(t + 0.089, 149, 0.594, 0.78)
  for (let j = 0; j < (event.pattern === 1 ? 9 : 4); j++)
    burst(t + 0.127 + 0.041 * j + Math.random() * 0.057, 2590, 0.078, 0.117)
}

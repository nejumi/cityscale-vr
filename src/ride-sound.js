// Mechanical sound and Touch feedback share the same travel events. No camera shake.
const unit = (x) => Math.min(1, Math.max(0, x))
const railJoints = [1.4, 3.5, 9.7, 11.8]
const roadJoints = [5.4, 8.05]
export function rideState(v) {
  return {
    distance: 0,
    x: v.x,
    z: v.z,
    speed: Math.abs(v.speed),
    door: v.door,
    gear: 1,
    rpm: 810,
    lastBlocked: false,
    load: 0,
    elapsed: 0,
    lastImpact: -1,
    lastGear: -1,
    count: 0
  }
}
export function updateRide(a, v, controls, dt, emit) {
  const speed = Math.abs(v.speed),
    rail = v.kind === 'rail'
  const ds = Math.hypot(v.x - a.x, v.z - a.z)
  const before = a.distance
  a.elapsed += dt
  a.x = v.x
  a.z = v.z
  // Transfers and a navigator realignment are not wheel travel.
  if (ds < Math.max(2, Math.max(a.speed, speed) * dt * 1.8)) a.distance += ds
  const play = (type, gain, side = 0) => {
    a.count++
    a.last = type
    emit(type, gain, side)
  }
  if (rail) {
    if (a.door === 1 && v.door < 1) play('door', 0.52)
    if (a.door === 0 && v.door > 0) play('release', 0.7)
    if (a.door > 0 && v.door === 0) play('latch', 0.7)
    a.door = v.door
  } else {
    const gas = unit(Math.max(controls.gas || 0, controls.reverse || 0))
    const load = controls.brake || v.blocked || v.waiting ? 0 : gas
    a.load += (load - a.load) * (1 - Math.exp(-dt * 9))
    // Shift hysteresis prevents chatter at intersections and on coast-down.
    let gear = a.gear
    if (v.speed < 0) gear = 1
    else if (gear < 3 && speed > [0, 5.8, 10.9][gear]) gear++
    else if (gear > 1 && speed < [0, 0, 4.4, 8.8][gear]) gear--
    if (gear !== a.gear) {
      a.gear = gear
      if (!v.blocked && speed > 1 && a.elapsed - a.lastGear > 0.42) {
        play('shift', 0.44)
        a.lastGear = a.elapsed
      }
    }
    const rpm = Math.min(4750, 810 + speed * [0, 462, 265, 182][gear] + a.load * 610)
    a.rpm += (rpm - a.rpm) * (1 - Math.exp(-dt * 8))
    if (a.speed > 1.1 && v.blocked && !a.lastBlocked && a.elapsed - a.lastImpact > 0.46) {
      play('bump', 0.35 + 0.6 * unit(a.speed / 9))
      a.lastImpact = a.elapsed
    }
    if (a.speed > 0.23 && speed <= 0.23 && !v.blocked && (controls.brake || controls.reverse || v.waiting))
      play('brakes', 0.36)
    a.lastBlocked = !!v.blocked
  }
  if (speed > 0.4 && before < a.distance) {
    const points = rail ? railJoints : roadJoints
    for (let i = 0; i < points.length; i++) {
      const d = points[i],
        period = rail ? 24 : 31
      if (Math.floor((before - d) / period) !== Math.floor((a.distance - d) / period)) {
        const weight = rail ? (i < 2 ? 0.95 : 0.68) : 0.49
        play(
          rail ? 'joint' : 'seam',
          (0.26 + 0.74 * unit(speed / 10)) * weight * (i % 2 ? 0.82 : 1),
          i % 2 ? 1 : -1
        )
      }
    }
  }
  a.speed = speed
}
// Profiles are frequency, peak, decay in seconds, haptic amplitude and duration in ms.
const profiles = {
  joint: [117, 0.23, 0.153, 0.36, 30],
  seam: [78, 0.14, 0.124, 0.21, 23],
  shift: [107, 0.14, 0.092, 0.27, 39],
  bump: [57, 0.22, 0.225, 0.48, 65],
  latch: [191, 0.17, 0.105, 0.29, 30],
  door: [254, 0.07, 0.21, 0.12, 19],
  brakes: [490, 0.08, 0.35, 0.11, 23],
  release: [362, 0.105, 0.47, 0.14, 23]
}
export function touch(inputs, strength, type, gain, side) {
  if (!inputs || !strength) return
  const [, , , amplitude, duration] = profiles[type]
  for (const input of inputs) {
    const gamepad = input.gamepad,
      act = gamepad?.hapticActuators?.[0] || gamepad?.vibrationActuator
    if (!act) continue
    const amount = unit(
      strength * gain * amplitude * (side && side < 0 !== (input.handedness === 'left') ? 0.68 : 1)
    )
    try {
      const result = act.pulse
        ? act.pulse(amount, duration)
        : act.playEffect?.('dual-rumble', { duration, strongMagnitude: amount, weakMagnitude: amount * 0.5 })
      result?.catch?.(() => {})
    } catch {
      /* A disconnected or unsupported controller is a silent fallback. */
    }
  }
}
// Short PCM sounds are made once per type, then replayed with small changes in
// pitch, stereo position and amplitude. No procedural work on the audio thread.
function impulse(ctx, type) {
  const [hz, level, span] = profiles[type],
    rate = ctx.sampleRate
  const clip = ctx.createBuffer(1, Math.ceil(rate * span), rate)
  const data = clip.getChannelData(0)
  let seed = 93851,
    lo = 0,
    hi = 0
  const air = ['door', 'brakes', 'release'].includes(type)
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const n = seed / 2147483648 - 1
    lo += 0.081 * (n - lo)
    hi += 0.4 * (n - hi)
    const t = i / rate,
      f = t / span,
      w = 2 * Math.PI * t * hz
    const body = Math.sin(w) * 0.67 + Math.sin(w * 1.89) * 0.25 + Math.sin(w * 4.42) * 0.14
    const attack = Math.min(1, t / (air ? 0.018 : 0.002))
    const metal = Math.sin(w * 9.31) * 0.16 + Math.sin(w * 14.41) * 0.11
    const hit = body + (n - hi) * 0.46 * Math.exp(-26 * f) + metal * Math.exp(-2 * f)
    data[i] = attack * level * Math.exp(-5.8 * f) * (air ? (hi - lo) * 1.45 : hit)
  }
  return clip
}
export function motor(ctx, kind) {
  const bus = ctx.createGain()
  bus.gain.value = 0.0001
  bus.connect(ctx.destination)
  const layers = []
  const layer = (harmonics) => {
    const o = ctx.createOscillator(),
      level = ctx.createGain()
    o.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics)))
    o.connect(level).connect(bus)
    level.gain.value = 0
    o.start()
    layers.push([o, level])
  }
  const car = kind === 'car'
  layer(car ? [0, 0.28, 1, 0.48, 0.26, 0.14, 0.17, 0.03, 0.06] : [0, 0.68, 1, 0.11, 0.08, 0.08, 0.025])
  layer(car ? [0, 0.83, 0.24, 0.14, 0.25, 0.09] : [0, 0.95, 0.15, 0.04])
  function set(index, hz, gain) {
    const [o, g] = layers[index]
    o.frequency.setTargetAtTime(hz, ctx.currentTime, 0.033)
    g.gain.setTargetAtTime(gain, ctx.currentTime, 0.046)
  }
  let alive = false
  const buffer = {}
  return {
    update(a) {
      if (!alive) {
        bus.gain.setTargetAtTime(0.78, ctx.currentTime, 0.037)
        alive = true
      }
      if (car) {
        const fire = a.rpm / 30
        set(0, fire, 0.033 + 0.04 * a.load + 0.017 * unit(a.speed / 9))
        set(1, 2.009 * fire, 0.012 + 0.016 * a.load)
      } else {
        const run = unit(a.speed / 7)
        set(0, 37 + a.speed * 4.8, 0.041 * run)
        set(1, 156 + a.speed * 31, 0.011 * run)
      }
    },
    hit(type, gain, side) {
      const src = ctx.createBufferSource(),
        g = ctx.createGain()
      src.buffer = buffer[type] ??= impulse(ctx, type)
      src.playbackRate.value = 1 + side * 0.042
      g.gain.value = gain
      src.connect(g)
      if (ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner()
        pan.pan.value = side * 0.23
        g.connect(pan).connect(bus)
      } else g.connect(bus)
      src.start()
    },
    quiet() {
      if (alive) bus.gain.setTargetAtTime(0, ctx.currentTime, 0.022)
      alive = false
    },
    dispose() {
      this.quiet()
      for (const [o] of layers) o.stop(ctx.currentTime + 0.14)
      setTimeout(() => bus.disconnect(), 240)
    }
  }
}
export function rideFeedback() {
  let ctx, synth, v, state
  function prime() {
    try {
      ctx ??= new AudioContext()
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    } catch {}
  }
  function stop() {
    synth?.dispose()
    v = synth = state = null
  }
  return {
    prime,
    stop,
    quiet: () => synth?.quiet(),
    read: () => state && { ...state, audio: ctx?.state },
    start(vehicle, mute) {
      stop()
      if (!['car', 'rail'].includes(vehicle.kind)) return
      v = vehicle
      state = rideState(v)
      if (!mute) prime()
    },
    step(dt, controls, mute, session, vibration) {
      if (!v || !dt) return
      if (mute) synth?.quiet()
      else if (ctx?.state === 'running' && !synth) synth = motor(ctx, v.kind)
      updateRide(state, v, controls, dt, (type, gain, side) => {
        if (!mute) synth?.hit(type, gain, side)
        if (session) touch(session.inputSources, vibration, type, gain, side)
      })
      if (!mute) synth?.update(state)
      return state
    }
  }
}

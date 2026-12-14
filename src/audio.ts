export class Sound {
  muted = false
  private context?: AudioContext
  private stream?: MediaStream
  private analyser?: AnalyserNode
  private samples = new Float32Array(1024)
  private baseline = 0.01
  private armed = false
  private quiet = 0
  private calibration = 0
  level = 0
  unlock() {
    if (!window.AudioContext) return
    this.context ??= new AudioContext()
    void this.context.resume()
  }
  play(kind: 'brake' | 'save' | 'crash' | 'fare' | 'bell') {
    const ctx = this.context
    if (!ctx || this.muted) return
    const note = (from: number, to: number, delay: number, len: number, volume: number) => {
      const start = ctx.currentTime + delay
      const oscillator = ctx.createOscillator(),
        gain = ctx.createGain()
      oscillator.type = kind === 'crash' ? 'sawtooth' : 'triangle'
      oscillator.frequency.setValueAtTime(from, start)
      oscillator.frequency.exponentialRampToValueAtTime(to, start + len)
      gain.gain.setValueAtTime(0.001, start)
      gain.gain.linearRampToValueAtTime(volume, start + 0.016)
      gain.gain.exponentialRampToValueAtTime(0.001, start + len)
      oscillator.connect(gain).connect(ctx.destination)
      oscillator.start(start)
      oscillator.stop(start + len)
    }
    if (kind === 'bell') {
      for (const delay of [0, 0.28]) {
        note(880, 870, delay, 0.65, 0.085)
        note(1754, 1740, delay, 0.41, 0.035)
      }
    }
    if (kind === 'brake') note(340, 69, 0, 0.32, 0.16)
    if (kind === 'crash') {
      note(138, 25, 0, 0.7, 0.21)
      note(320, 35, 0.07, 0.45, 0.12)
    }
    if (kind === 'save' || kind === 'fare') {
      note(660, 660, 0.11, 0.21, 0.08)
      note(990, 990, 0.23, 0.26, 0.08)
      if (kind === 'fare') note(1320, 1320, 0.39, 0.25, 0.075)
    }
  }
  attach(stream: MediaStream) {
    this.stream = stream
    const ctx = this.context!
    this.analyser = ctx.createAnalyser()
    this.analyser.fftSize = this.samples.length
    ctx.createMediaStreamSource(stream).connect(this.analyser)
    this.baseline = 0.008
    this.calibration = 0.65
    this.quiet = 0
    this.armed = false
  }
  get available() {
    return this.stream?.getAudioTracks()[0]?.readyState === 'live'
  }
  enable(value: boolean) {
    this.stream?.getAudioTracks().forEach((track) => (track.enabled = value))
    this.armed = false
    this.quiet = 0
  }
  stop() {
    this.stream?.getTracks().forEach((track) => track.stop())
    this.stream = undefined
    this.analyser = undefined
    this.level = 0
  }
  sample(dt: number) {
    if (!this.analyser) return false
    this.analyser.getFloatTimeDomainData(this.samples)
    let power = 0
    for (const v of this.samples) power += v * v
    const rms = Math.sqrt(power / this.samples.length)
    const threshold = Math.max(0.045, Math.min(0.32, this.baseline * 3.8))
    this.level = Math.min(1, rms / threshold)
    if (this.calibration > 0) {
      this.baseline += (rms - this.baseline) * 0.12
      this.calibration -= dt
      return false
    }
    if (rms < threshold * 0.67) {
      this.baseline += (rms - this.baseline) * 0.015
      this.quiet += dt
      if (this.quiet > 0.24) this.armed = true
    } else {
      this.quiet = 0
      if (this.armed && rms >= threshold) {
        this.armed = false
        return true
      }
    }
    return false
  }
}

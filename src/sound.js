// Som feito na hora com WebAudio: não há ficheiros. Só existe depois de se carregar no botão.
export function createSound() {
  let audio
  let master
  let noise
  let rumble
  let debt = 0
  let on = false

  const start = () => {
    audio = new AudioContext()
    master = audio.createGain()
    master.gain.value = 0
    master.connect(audio.createDynamicsCompressor()).connect(audio.destination)
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const low = audio.createOscillator()
    const filter = audio.createBiquadFilter()
    const gain = audio.createGain()
    low.type = 'sawtooth'
    low.frequency.value = 32
    filter.frequency.value = 90
    gain.gain.value = 0
    low.connect(filter).connect(gain).connect(master)
    low.start()
    rumble = { low, filter, gain }
  }
  // ruído filtrado que desce de `from` para `to` hertz
  const burst = (at, length, from, to, volume, type = 'lowpass') => {
    const source = audio.createBufferSource()
    const filter = audio.createBiquadFilter()
    const gain = audio.createGain()
    source.buffer = noise
    filter.type = type
    filter.frequency.setValueAtTime(from, at)
    filter.frequency.exponentialRampToValueAtTime(to, at + length)
    gain.gain.setValueAtTime(volume, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
    source.connect(filter).connect(gain).connect(master)
    source.start(at, Math.random(), length)
  }
  const tone = (at, length, from, to, volume, type = 'sine') => {
    const wave = audio.createOscillator()
    const gain = audio.createGain()
    wave.type = type
    wave.frequency.setValueAtTime(from, at)
    wave.frequency.exponentialRampToValueAtTime(to, at + length)
    gain.gain.setValueAtTime(volume, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
    wave.connect(gain).connect(master)
    wave.start(at)
    wave.stop(at + length)
  }
  const click = (at, volume) => {
    burst(at, 0.03, 2600 + Math.random() * 2200, 1800, volume, 'bandpass')
    tone(at, 0.05, 190 + Math.random() * 60, 90, volume * 0.5)
  }

  return {
    toggle() {
      if (!audio) start()
      on = !on
      audio.resume()
      master.gain.setTargetAtTime(on ? 0.6 : 0, audio.currentTime, 0.05)
      return on
    },
    // cada letra tem a sua nota, numa escala em que nada soa mal
    key(char) {
      if (!on) return
      const step = char.toLowerCase().charCodeAt(0) % 15
      const pitch = 196 * 2 ** (([0, 2, 4, 7, 9][step % 5] + 12 * Math.floor(step / 5)) / 12)
      click(audio.currentTime, 0.7)
      tone(audio.currentTime, 0.7, pitch, pitch, 0.22, 'triangle')
    },
    // o scroll soa a teclas: quanto mais depressa, mais teclas
    scroll(distance) {
      if (!on) return
      debt = Math.min(5, debt + distance * 70)
      while (debt >= 1) {
        click(audio.currentTime + Math.random() * 0.04, 0.12 + Math.random() * 0.16)
        debt--
      }
    },
    pull(amount) {
      if (!on) return
      const now = audio.currentTime
      rumble.gain.gain.setTargetAtTime(amount * 0.55, now, 0.05)
      rumble.low.frequency.setTargetAtTime(32 + amount * 46, now, 0.05)
      rumble.filter.frequency.setTargetAtTime(90 + amount * 520, now, 0.05)
    },
    blast(strength) {
      if (!on) return
      burst(audio.currentTime, 0.4 + strength * 1.1, 1800 + strength * 3000, 60, Math.min(1, strength))
      tone(audio.currentTime, 0.3 + strength * 0.7, 130, 28, Math.min(1, strength))
    },
    close: () => audio?.close(),
  }
}

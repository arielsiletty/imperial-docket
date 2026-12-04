export function createStrikeAudio() {
  let context: AudioContext | undefined;
  let output: GainNode | undefined;
  let sample: AudioBuffer | undefined;
  let muted = false;

  return {
    prepare() {
      try {
        if (!context) {
          context = new AudioContext();
          output = context.createGain();
          output.gain.value = muted ? 0 : 0.34;
          output.connect(context.destination);
        }
        if (context.state === 'suspended') {
          void context.resume().catch(() => {});
        }
      } catch {
        // The hearing remains usable when the browser cannot start audio.
      }
    },
    setMuted(value: boolean) {
      muted = value;
      if (context && output) {
        output.gain.setTargetAtTime(
          muted ? 0 : 0.34,
          context.currentTime,
          0.015
        );
      }
    },
    play() {
      if (!context || !output || muted || context.state !== 'running') return;
      if (!sample) {
        const rate = context.sampleRate;
        sample = context.createBuffer(1, Math.round(rate * 0.21), rate);
        const waveform = sample.getChannelData(0);
        let seed = 0x52da;
        let noise = 0;
        for (let i = 0; i < waveform.length; i++) {
          const time = i / rate;
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          noise += 0.26 * (seed / 0x80000000 - 1 - noise);
          const body =
            Math.sin(2 * Math.PI * 224 * time) * Math.exp(-time * 35);
          const edge =
            Math.sin(2 * Math.PI * 417 * time) * Math.exp(-time * 64);
          const transient = noise * Math.exp(-time * 105);
          waveform[i] =
            Math.min(1, time * 1300) *
            (0.48 * body + 0.23 * edge + 0.55 * transient);
        }
      }
      const source = context.createBufferSource();
      source.buffer = sample;
      source.connect(output);
      source.start();
    },
    dispose() {
      if (context && context.state !== 'closed')
        void context.close().catch(() => {});
    },
  };
}

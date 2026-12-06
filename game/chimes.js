let audio;

export function playSignal(kind) {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
    const pitches = { tile: [330], clear: [246], reject: [196, 147], dispatch: [392, 523, 659] };
    pitches[kind].forEach((pitch, index) => {
      const start = audio.currentTime + index * .09;
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = pitch;
      volume.gain.setValueAtTime(.0001, start);
      volume.gain.exponentialRampToValueAtTime(.075, start + .013);
      volume.gain.exponentialRampToValueAtTime(.0001, start + .16);
      oscillator.connect(volume).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + .17);
    });
  } catch {
    // Audio is optional and may be unavailable in some browser configurations.
  }
}

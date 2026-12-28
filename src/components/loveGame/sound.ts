// Tiny synth chimes, so there is nothing to download and nothing to licence.
const TUNES = { open: [659, 880, 1175], heart: [988, 1319], bad: [220, 165], win: [523, 659, 784, 1047, 784, 1047] };
let audio: AudioContext | undefined;

export function chime(name: keyof typeof TUNES) {
  try {
    audio ??= new AudioContext();
    void audio.resume();
    TUNES[name].forEach((hz, i) => {
      const at = audio!.currentTime + i * 0.09;
      const tone = audio!.createOscillator();
      const gain = audio!.createGain();
      tone.type = "triangle";
      tone.frequency.value = hz;
      gain.gain.setValueAtTime(0.12, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.35);
      tone.connect(gain).connect(audio!.destination);
      tone.start(at);
      tone.stop(at + 0.36);
    });
  } catch {
    // No sound on this device: the game plays the same without it.
  }
}

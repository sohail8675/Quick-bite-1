// Web Audio API based synthesized loud alert sound for kitchen order notifications

let audioCtx: AudioContext | null = null;
let alertIntervalId: number | null = null;

const getAudioContext = (): AudioContext | null => {
  if (typeof window === 'undefined') return null;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx || audioCtx.state === 'closed') {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  } catch (e) {
    console.warn('AudioContext not supported or blocked:', e);
    return null;
  }
};

/**
 * Plays an urgent, loud multi-tone alert chime (like a restaurant kitchen POS buzzer / order bell)
 */
export const playLoudAlertSound = (volume: number = 0.9): void => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const playChimeTone = (freq: number, startOffset: number, duration: number, toneType: OscillatorType = 'triangle') => {
      const startTime = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = toneType;
      osc.frequency.setValueAtTime(freq, startTime);

      // Attack
      gain.gain.setValueAtTime(0.01, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.03);
      // Decay & Release
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    // Urgent two-burst restaurant notification pattern:
    // Burst 1: High crisp alert chime (Ding-Dong-Ding)
    playChimeTone(880, 0.0, 0.22, 'triangle');       // A5
    playChimeTone(1174.66, 0.12, 0.25, 'sine');     // D6
    playChimeTone(1396.91, 0.26, 0.32, 'triangle'); // F6
    playChimeTone(1760, 0.42, 0.45, 'sine');        // A6 (High punch)

    // Burst 2: Rapid secondary confirmation chimes
    playChimeTone(987.77, 0.65, 0.2, 'triangle');   // B5
    playChimeTone(1318.51, 0.78, 0.28, 'sine');     // E6
    playChimeTone(1567.98, 0.92, 0.42, 'triangle'); // G6
  } catch (err) {
    console.warn('Could not play loud alert sound:', err);
  }
};

/**
 * Starts repeating loud alert sound until stopped or order accepted
 */
export const startRepeatingAlert = (intervalMs: number = 6000): void => {
  stopRepeatingAlert();
  playLoudAlertSound();
  alertIntervalId = window.setInterval(() => {
    playLoudAlertSound();
  }, intervalMs);
};

export const stopRepeatingAlert = (): void => {
  if (alertIntervalId !== null) {
    clearInterval(alertIntervalId);
    alertIntervalId = null;
  }
};

/**
 * Professional Web Audio API Synthesizer to create sound and warning effects locally.
 * Prevents dependency crashes and missing asset errors.
 */

let audioCtx: AudioContext | null = null;
let sirenOscillator: OscillatorNode | null = null;
let sirenGain: GainNode | null = null;
let modulationInterval: number | null = null;

export const playWarningSiren = () => {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    // Stop former siren if any
    stopWarningSiren();

    sirenOscillator = audioCtx.createOscillator();
    sirenGain = audioCtx.createGain();

    sirenOscillator.type = 'sawtooth';
    sirenOscillator.frequency.setValueAtTime(450, audioCtx.currentTime);

    // Filter to make it sounding less harsh but loud
    const lowpass = audioCtx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(1000, audioCtx.currentTime);

    sirenOscillator.connect(lowpass);
    lowpass.connect(sirenGain);
    sirenGain.connect(audioCtx.destination);

    // Initial siren gain volume
    sirenGain.gain.setValueAtTime(0.3, audioCtx.currentTime);

    sirenOscillator.start();

    // Modulate the frequency up and down to simulate a real emergency vehicle/alarm siren
    let goingUp = true;
    let freq = 450;
    
    modulationInterval = window.setInterval(() => {
      if (!audioCtx || !sirenOscillator) return;
      
      if (goingUp) {
        freq += 40;
        if (freq >= 850) goingUp = false;
      } else {
        freq -= 40;
        if (freq <= 450) goingUp = true;
      }
      
      sirenOscillator.frequency.setValueAtTime(freq, audioCtx.currentTime);
    }, 45);

  } catch (error) {
    console.warn('AudioContext could not start:', error);
  }
};

export const stopWarningSiren = () => {
  if (modulationInterval) {
    clearInterval(modulationInterval);
    modulationInterval = null;
  }

  if (sirenOscillator) {
    try {
      sirenOscillator.stop();
    } catch (e) {}
    sirenOscillator.disconnect();
    sirenOscillator = null;
  }

  if (sirenGain) {
    sirenGain.disconnect();
    sirenGain = null;
  }
};

export const playBeepSound = (freq = 800, duration = 0.1) => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);

    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
    osc.stop(ctx.currentTime + duration);
  } catch (e) {}
};

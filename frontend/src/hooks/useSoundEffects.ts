import { useCallback, useRef } from 'react';

type SoundType = 'success' | 'error' | 'click' | 'complete' | 'notification';

const createAudioContext = () => {
  try {
    return new (window.AudioContext || (window as any).webkitAudioContext)();
  } catch {
    return null;
  }
};

const playTone = (frequency: number, duration: number, type: OscillatorType = 'sine') => {
  const audioContext = createAudioContext();
  if (!audioContext) return;

  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  oscillator.frequency.value = frequency;
  oscillator.type = type;

  gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);

  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + duration);
};

export function useSoundEffects() {
  const audioEnabledRef = useRef(true);

  const playSound = useCallback((type: SoundType) => {
    if (!audioEnabledRef.current) return;

    switch (type) {
      case 'success':
        // Успешное действие - приятный звук
        playTone(523.25, 0.1); // C5
        setTimeout(() => playTone(659.25, 0.1), 100); // E5
        setTimeout(() => playTone(783.99, 0.2), 200); // G5
        break;
      case 'error':
        // Ошибка - низкий звук
        playTone(200, 0.2, 'sawtooth');
        setTimeout(() => playTone(150, 0.3, 'sawtooth'), 100);
        break;
      case 'click':
        // Клик - короткий звук
        playTone(800, 0.05, 'square');
        break;
      case 'complete':
        // Завершение - торжественный звук
        playTone(523.25, 0.15); // C5
        setTimeout(() => playTone(659.25, 0.15), 150); // E5
        setTimeout(() => playTone(783.99, 0.15), 300); // G5
        setTimeout(() => playTone(1046.50, 0.3), 450); // C6
        break;
      case 'notification':
        // Уведомление - мягкий звук
        playTone(440, 0.1); // A4
        setTimeout(() => playTone(880, 0.15), 100); // A5
        break;
    }
  }, []);

  const toggleSound = useCallback(() => {
    audioEnabledRef.current = !audioEnabledRef.current;
    return audioEnabledRef.current;
  }, []);

  const isSoundEnabled = useCallback(() => audioEnabledRef.current, []);

  return { playSound, toggleSound, isSoundEnabled };
}

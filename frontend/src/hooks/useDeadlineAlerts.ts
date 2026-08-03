import { useEffect, useState, useRef } from 'react';

const THRESHOLDS = [60, 30, 15, 5] as const;

export type DeadlineAlert = {
  minutes: number;
  message: string;
};

function storageKey(attemptId: number) {
  return `deadline-alerts-${attemptId}`;
}

function loadFired(attemptId: number): number[] {
  try {
    const raw = sessionStorage.getItem(storageKey(attemptId));
    return raw ? (JSON.parse(raw) as number[]) : [];
  } catch {
    return [];
  }
}

function saveFired(attemptId: number, fired: number[]) {
  sessionStorage.setItem(storageKey(attemptId), JSON.stringify(fired));
}

const MESSAGES: Record<'ru' | 'en', Record<number, string>> = {
  ru: {
    60: 'До конца контрольной остался 1 час.',
    30: 'До конца контрольной осталось 30 минут.',
    15: 'До конца контрольной осталось 15 минут.',
    5: 'До конца контрольной осталось 5 минут!',
  },
  en: {
    60: '1 hour left until the end of the assignment.',
    30: '30 minutes left until the end of the assignment.',
    15: '15 minutes left until the end of the assignment.',
    5: '5 minutes left until the end of the assignment!',
  },
};

function currentLanguage(): 'ru' | 'en' {
  return localStorage.getItem('processcheck_language') === 'en' ? 'en' : 'ru';
}

export function useDeadlineAlerts(
  attemptId: number | undefined,
  deadlineAt: string | undefined,
  enabled: boolean,
  onExpired?: () => void,
) {
  const [timeLeft, setTimeLeft] = useState('');
  const [alerts, setAlerts] = useState<DeadlineAlert[]>([]);
  const [isLow, setIsLow] = useState(false);
  const [expired, setExpired] = useState(false);
  const expiredCalledRef = useRef(false);

  useEffect(() => {
    if (!deadlineAt || !enabled) return;

    function tick() {
      const diff = new Date(deadlineAt!).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft(currentLanguage() === 'en' ? 'Time expired' : 'Время истекло');
        setExpired(true);
        setIsLow(true);
        
        // Call onExpired callback only once when deadline expires
        if (onExpired && !expiredCalledRef.current) {
          expiredCalledRef.current = true;
          onExpired();
        }
        return;
      }
      setExpired(false);
      const h = Math.floor(diff / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1000);
      setTimeLeft(`${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
      setIsLow(diff < 15 * 60_000);

      if (!attemptId) return;
      const minutesLeft = diff / 60_000;
      const fired = loadFired(attemptId);
      const newly: DeadlineAlert[] = [];

      for (const threshold of THRESHOLDS) {
        if (fired.includes(threshold)) continue;
        if (minutesLeft <= threshold && minutesLeft > 0) {
          fired.push(threshold);
          newly.push({ minutes: threshold, message: MESSAGES[currentLanguage()][threshold] });
        }
      }

      if (newly.length) {
        saveFired(attemptId, fired);
        setAlerts((prev) => [...newly, ...prev].slice(0, 4));
      }
    }

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [attemptId, deadlineAt, enabled]);

  function dismissAlert(minutes: number) {
    setAlerts((prev) => prev.filter((a) => a.minutes !== minutes));
  }

  return { timeLeft, alerts, dismissAlert, isLow, expired };
}

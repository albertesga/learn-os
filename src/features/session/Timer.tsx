import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { mmss } from '@/features/practice/format';

const beep = () => {
  // A short tone made by the system: no audio files and no network.
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
    osc.onended = () => void ctx.close();
  } catch {
    // No audio: the timer is also visible.
  }
};

interface TimerProps {
  seconds: number;
  onEnd: () => void;
  /** Starts by itself. */
  auto?: boolean;
}

/** Countdown that can be paused, with a tone at the end. */
export function Timer({ seconds, onEnd, auto = false }: TimerProps) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(auto);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    if (!running) return;
    const until = Date.now() + left * 1000;
    const t = setInterval(() => {
      const rest = Math.max(0, Math.round((until - Date.now()) / 1000));
      setLeft(rest);
      if (rest === 0) {
        setRunning(false);
        beep();
        end.current();
      }
    }, 250);
    return () => clearInterval(t);
    // `left` is only the starting point of each run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);
  return (
    <div className="flex items-center gap-5">
      <p role="timer" aria-label="Tiempo restante" className="font-display text-6xl font-bold tabular-nums">
        {mmss(left)}
      </p>
      <Button variant="domain" onClick={() => (left === 0 ? setLeft(seconds) : setRunning(!running))}>
        {running ? <Pause /> : <Play />}
        {running ? 'Pausar' : left === 0 ? 'Otra vez' : auto || left < seconds ? 'Seguir' : 'Empezar a hablar'}
      </Button>
    </div>
  );
}

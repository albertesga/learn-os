import { Button } from '@/components/ui/button';
import { SELF } from './selfAnswer';

/** Buttons to say how a self-judged answer went. */
export function SelfGrade({ onGrade }: { onGrade: (n: number) => void }) {
  return (
    <>
      <p className="font-semibold">¿Cómo ha ido?</p>
      <div className="flex flex-wrap gap-2">
        {SELF.map((s, i) => (
          <Button key={s.rating} variant={s.rating === 3 ? 'default' : 'outline'} onClick={() => onGrade(i + 1)}>
            {i + 1}. {s.label}
          </Button>
        ))}
      </div>
    </>
  );
}

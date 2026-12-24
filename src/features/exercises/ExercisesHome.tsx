import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PracticeHome } from '@/features/practice/PracticeHome';
import type { Round } from '@/lib/ipc/lesson';
import { ExerciseGallery } from './ExerciseGallery';

interface Props {
  onStart: (round: Round, name: string) => void;
  onOpenPath: (domainId: string) => void;
}

/** The gallery, and behind a link the practice by method, for whoever wants to choose the technique and the rubric. */
export function ExercisesHome({ onStart, onOpenPath }: Props) {
  const [methods, setMethods] = useState(false);
  if (methods) {
    return (
      <div className="grid justify-items-start gap-5 *:w-full">
        <Button variant="ghost" className="w-auto" onClick={() => setMethods(false)}>
          <ArrowLeft /> Volver a los ejercicios
        </Button>
        <PracticeHome />
      </div>
    );
  }
  return (
    <div>
      <ExerciseGallery onStart={onStart} onOpenPath={onOpenPath} />
      <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t-2 pt-6">
        <p className="text-muted-foreground">¿Prefieres elegir la técnica y evaluarte con una rúbrica?</p>
        <Button variant="outline" onClick={() => setMethods(true)}>
          Practicar por metodología
        </Button>
      </div>
    </div>
  );
}

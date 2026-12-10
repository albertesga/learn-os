import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Field, Input, Select } from '@/components/ui/field';
import { FOCUS_MINUTES, LABELS, VIDEO_MINUTES, VIDEO_SOURCES, WALK_TALK_MINUTES } from '@/lib/domain/profile';
import type { SessionPreference } from '@/lib/ipc/profile';
import type { StepProps } from '../types';

const DESCRIPTION: Record<SessionPreference['sessionType'], string> = {
  focus: 'Estudio concentrado delante de la pantalla.',
  video: 'Aprendizaje audiovisual: documentales, clases, charlas…',
  walk_talk: 'Práctica hablada mientras caminas.',
};

const toggle = (list: number[] | string[], v: number | string) =>
  (list as (number | string)[]).includes(v) ? (list as (number | string)[]).filter((x) => x !== v) : [...list, v];

export function FormatsStep({ data, onChange, errors }: StepProps) {
  const set = (type: SessionPreference['sessionType'], patch: Partial<SessionPreference>) =>
    onChange({ ...data, sessions: data.sessions.map((s) => (s.sessionType === type ? { ...s, ...patch } : s)) });

  return (
    <div className="space-y-4">
      {errors.sessions && (
        <p role="alert" className="text-sm text-destructive">
          {errors.sessions}
        </p>
      )}
      {data.sessions.map((s) => {
        const name = LABELS.session[s.sessionType];
        return (
          <Card key={s.sessionType} className="space-y-4" aria-label={name}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>{name}</CardTitle>
                <CardDescription>{DESCRIPTION[s.sessionType]}</CardDescription>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4"
                  checked={s.enabled}
                  onChange={(e) => set(s.sessionType, { enabled: e.target.checked })}
                />
                Activa
              </label>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Duración por defecto">
                {(id) =>
                  s.sessionType === 'video' ? (
                    <Input
                      id={id}
                      type="number"
                      min={VIDEO_MINUTES.min}
                      max={VIDEO_MINUTES.max}
                      step={5}
                      value={s.defaultMinutes}
                      onChange={(e) => {
                        const v = Math.round(Number(e.target.value) || VIDEO_MINUTES.min);
                        set('video', { defaultMinutes: Math.min(VIDEO_MINUTES.max, Math.max(VIDEO_MINUTES.min, v)) });
                      }}
                    />
                  ) : (
                    <Select
                      id={id}
                      value={s.defaultMinutes}
                      onChange={(e) => set(s.sessionType, { defaultMinutes: Number(e.target.value) })}
                    >
                      {(s.sessionType === 'focus' ? FOCUS_MINUTES : WALK_TALK_MINUTES).map((m) => (
                        <option key={m} value={m}>
                          {m} min
                        </option>
                      ))}
                    </Select>
                  )
                }
              </Field>
              <Field label="Actividad por defecto">
                {(id) => (
                  <Input
                    id={id}
                    maxLength={200}
                    value={s.defaultActivity}
                    onChange={(e) => set(s.sessionType, { defaultActivity: e.target.value })}
                    placeholder="p. ej. repasar vocabulario"
                  />
                )}
              </Field>
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Días preferidos</legend>
              <div className="flex flex-wrap gap-2">
                {LABELS.day.map((d, i) => (
                  <Chip
                    key={d}
                    selected={s.preferredDays.includes(i)}
                    onToggle={() =>
                      set(s.sessionType, { preferredDays: (toggle(s.preferredDays, i) as number[]).sort() })
                    }
                  >
                    {d}
                  </Chip>
                ))}
              </div>
            </fieldset>
            {s.sessionType === 'video' && (
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Fuentes</legend>
                <div className="flex flex-wrap gap-2">
                  {VIDEO_SOURCES.map((src) => (
                    <Chip
                      key={src}
                      selected={s.sources.includes(src)}
                      onToggle={() => set('video', { sources: toggle(s.sources, src) as string[] })}
                    >
                      {LABELS.source[src]}
                    </Chip>
                  ))}
                </div>
              </fieldset>
            )}
          </Card>
        );
      })}
    </div>
  );
}

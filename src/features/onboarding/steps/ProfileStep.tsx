import { Chip } from '@/components/ui/chip';
import { Field, Input, Select } from '@/components/ui/field';
import { LABELS, TIME_SLOTS } from '@/lib/domain/profile';
import type { StepProps } from '../types';

export function ProfileStep({ data, onChange, errors }: StepProps) {
  const p = data.profile;
  const set = (patch: Partial<typeof p>) => onChange({ ...data, profile: { ...p, ...patch } });
  const toggleSlot = (slot: string) =>
    set({
      preferredTimeSlots: p.preferredTimeSlots.includes(slot)
        ? p.preferredTimeSlots.filter((s) => s !== slot)
        : [...p.preferredTimeSlots, slot],
    });
  return (
    <div className="space-y-6">
      <Field label="Nombre o apodo (opcional)" error={errors['profile.nickname']}>
        {(id, describedBy) => (
          <Input
            id={id}
            aria-describedby={describedBy}
            aria-invalid={!!errors['profile.nickname']}
            maxLength={60}
            value={p.nickname}
            onChange={(e) => set({ nickname: e.target.value })}
            placeholder="¿Cómo quieres que te llame?"
          />
        )}
      </Field>
      <Field label="Idioma de la interfaz" hint="De momento la interfaz solo está en español.">
        {(id, describedBy) => (
          <Select id={id} aria-describedby={describedBy} value={p.uiLanguage} onChange={(e) => set({ uiLanguage: e.target.value })}>
            {Object.entries(LABELS.language).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">¿Cuándo prefieres estudiar?</legend>
        <div className="flex flex-wrap gap-2">
          {TIME_SLOTS.map((slot) => (
            <Chip key={slot} selected={p.preferredTimeSlots.includes(slot)} onToggle={() => toggleSlot(slot)}>
              {LABELS.timeSlot[slot]}
            </Chip>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

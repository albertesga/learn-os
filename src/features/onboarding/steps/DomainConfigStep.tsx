import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import {
  CEFR_LEVELS,
  findGoal,
  GROUP_LABELS,
  LABELS,
  selectedDomains,
  setCefrGoal,
  toggleOption,
  updateDomainConfig,
} from '@/lib/domain/profile';
import { IpcError } from '@/lib/ipc/core';
import type { DomainConfig, LearningDomain, ProfileData, SessionType } from '@/lib/ipc/profile';
import type { StepProps } from '../types';
import { useCatalogMutations } from '../useProfile';

const SCALE = [1, 2, 3, 4, 5];
const MATERIAL_HINT: Record<string, string> = {
  english: 'Series, podcasts, libros o temas de conversación.',
  history: 'Libros, documentales o figuras concretas.',
  rhetoric: 'Discursos, debates u oradores que quieras analizar.',
  humor: 'Cómicos, estilos o especiales que quieras estudiar.',
};

export function DomainConfigStep({ data, catalog, onChange, errors }: StepProps) {
  return (
    <div className="space-y-6">
      {selectedDomains(data).map((config) => {
        const domain = catalog.find((d) => d.id === config.domainId);
        if (!domain) return null;
        return (
          <DomainCard key={config.domainId} domain={domain} config={config} data={data} onChange={onChange} errors={errors} />
        );
      })}
    </div>
  );
}

interface DomainCardProps {
  domain: LearningDomain;
  config: DomainConfig;
  data: ProfileData;
  onChange: (d: ProfileData) => void;
  errors: Record<string, string>;
}

function DomainCard({ domain, config, data, onChange }: DomainCardProps) {
  const set = (patch: Partial<DomainConfig>) => onChange(updateDomainConfig(data, domain.id, patch));
  const groups = [...new Set(domain.options.map((o) => o.groupKey))];
  const isEnglish = domain.id === 'english';
  return (
    <Card className="space-y-5" aria-label={domain.name}>
      <div>
        <CardTitle>
          {config.priorityRank}. {domain.name}
        </CardTitle>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Field label="Interés">
          {(id) => (
            <Select id={id} value={config.interestLevel} onChange={(e) => set({ interestLevel: Number(e.target.value) })}>
              {SCALE.map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Nivel percibido">
          {(id) => (
            <Select
              id={id}
              value={config.perceivedLevel ?? ''}
              onChange={(e) => set({ perceivedLevel: e.target.value ? Number(e.target.value) : null })}
            >
              <option value="">Sin indicar</option>
              {SCALE.map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Minutos por semana">
          {(id) => (
            <Input
              id={id}
              type="number"
              min={0}
              max={5040}
              step={5}
              value={config.weeklyMinutes}
              onChange={(e) => set({ weeklyMinutes: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
            />
          )}
        </Field>
        <Field label="Formato preferido">
          {(id) => (
            <Select
              id={id}
              value={config.preferredFormat}
              onChange={(e) => set({ preferredFormat: e.target.value as SessionType })}
            >
              {Object.entries(LABELS.session).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <Field label="¿Qué quieres conseguir?">
        {(id) => (
          <Textarea
            id={id}
            maxLength={500}
            value={config.desiredOutcome}
            onChange={(e) => set({ desiredOutcome: e.target.value })}
            placeholder="Resultado de aprendizaje deseado"
          />
        )}
      </Field>

      {isEnglish && <EnglishLevels domain={domain} data={data} onChange={onChange} />}

      {groups
        .filter((g) => !(isEnglish && g === 'english_skill'))
        .map((group) => (
          <fieldset key={group} className="space-y-2">
            <legend className="text-sm font-medium">{GROUP_LABELS[group] ?? group}</legend>
            <div className="flex flex-wrap gap-2">
              {domain.options
                .filter((o) => o.groupKey === group)
                .map((o) => (
                  <Chip
                    key={o.id}
                    selected={config.selectedOptions.some((s) => s.optionId === o.id)}
                    onToggle={() => onChange(toggleOption(data, domain.id, o.id))}
                  >
                    {o.label}
                  </Chip>
                ))}
            </div>
          </fieldset>
        ))}

      <AddTopic domainId={domain.id} data={data} onChange={onChange} />

      <Field label="Material que quieres estudiar" hint={MATERIAL_HINT[domain.id]}>
        {(id, describedBy) => (
          <Textarea
            id={id}
            aria-describedby={describedBy}
            maxLength={1000}
            value={config.studyMaterial}
            onChange={(e) => set({ studyMaterial: e.target.value })}
          />
        )}
      </Field>
    </Card>
  );
}

function LevelSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null | undefined;
  onChange: (v: string | null) => void;
}) {
  return (
    <Select aria-label={label} value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
      <option value="">—</option>
      {CEFR_LEVELS.map((l) => (
        <option key={l} value={l}>
          {l}
        </option>
      ))}
    </Select>
  );
}

function EnglishLevels({ domain, data, onChange }: { domain: LearningDomain; data: ProfileData; onChange: (d: ProfileData) => void }) {
  const overall = findGoal(data, domain.id, null);
  const config = data.domainConfigs.find((c) => c.domainId === domain.id);
  const skills = domain.options.filter((o) => o.groupKey === 'english_skill');
  return (
    <div className="space-y-4 rounded-md bg-muted p-4">
      <CardDescription>
        Usamos el MCER/CEFR (A1–C2) como marco de referencia orientativo, no como diagnóstico. Puedes indicar niveles
        distintos por destreza.
      </CardDescription>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Nivel CEFR actual (opcional)">
          {() => (
            <LevelSelect
              label="Nivel CEFR actual"
              value={overall?.currentLevel}
              onChange={(v) => onChange(setCefrGoal(data, domain.id, null, { currentLevel: v }))}
            />
          )}
        </Field>
        <Field label="Nivel CEFR objetivo">
          {() => (
            <LevelSelect
              label="Nivel CEFR objetivo"
              value={overall?.targetLevel}
              onChange={(v) => onChange(setCefrGoal(data, domain.id, null, { targetLevel: v }))}
            />
          )}
        </Field>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="py-1 font-medium">Destreza</th>
            <th className="py-1 font-medium">Nivel estimado</th>
            <th className="py-1 font-medium">Quiero mejorarla</th>
          </tr>
        </thead>
        <tbody>
          {skills.map((s) => (
            <tr key={s.id}>
              <td className="py-1 pr-2">{s.label}</td>
              <td className="py-1 pr-2">
                <LevelSelect
                  label={`Nivel de ${s.label}`}
                  value={findGoal(data, domain.id, s.key)?.currentLevel}
                  onChange={(v) => onChange(setCefrGoal(data, domain.id, s.key, { currentLevel: v }))}
                />
              </td>
              <td className="py-1">
                <Chip
                  selected={!!config?.selectedOptions.some((o) => o.optionId === s.id)}
                  onToggle={() => onChange(toggleOption(data, domain.id, s.id))}
                >
                  {config?.selectedOptions.some((o) => o.optionId === s.id) ? 'Sí' : 'No'}
                </Chip>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AddTopic({ domainId, data, onChange }: { domainId: string; data: ProfileData; onChange: (d: ProfileData) => void }) {
  const { addOption } = useCatalogMutations();
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string>();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    try {
      const option = await addOption.mutateAsync({ domainId, groupKey: 'topic', label });
      onChange(toggleOption(data, domainId, option.id));
      setLabel('');
    } catch (err) {
      setError(err instanceof IpcError ? err.message : 'No se pudo añadir el tema');
    }
  };
  return (
    <form onSubmit={submit} className="flex items-end gap-2">
      <div className="flex-1">
        <Field label="Añadir un tema propio" error={error}>
          {(id, describedBy) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              maxLength={80}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="p. ej. Imperio otomano"
            />
          )}
        </Field>
      </div>
      <Button type="submit" variant="outline" disabled={!label.trim() || addOption.isPending}>
        <Plus /> Añadir
      </Button>
    </form>
  );
}

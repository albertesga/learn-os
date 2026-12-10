import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Field, Input } from '@/components/ui/field';
import { moveDomain, selectedDomains, toggleDomain } from '@/lib/domain/profile';
import { IpcError } from '@/lib/ipc/core';
import type { StepProps } from '../types';
import { useCatalogMutations } from '../useProfile';

export function DomainsStep({ data, catalog, onChange, errors }: StepProps) {
  const { createDomain } = useCatalogMutations();
  const [name, setName] = useState('');
  const [createError, setCreateError] = useState<string>();
  const nameOf = (id: string) => catalog.find((d) => d.id === id)?.name ?? id;
  const ranked = selectedDomains(data);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(undefined);
    try {
      const { domain, config } = await createDomain.mutateAsync(name);
      // Add the new domain to the draft and select it.
      const withConfig = config ? { ...data, domainConfigs: [...data.domainConfigs, config] } : data;
      onChange(toggleDomain(withConfig, domain.id));
      setName('');
    } catch (err) {
      setCreateError(err instanceof IpcError ? err.message : 'No se pudo crear el área');
    }
  };

  return (
    <div className="space-y-6">
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">¿Qué quieres aprender?</legend>
        <div className="flex flex-wrap gap-2">
          {catalog.map((d) => {
            const cfg = data.domainConfigs.find((c) => c.domainId === d.id);
            return (
              <Chip key={d.id} selected={!!cfg?.isSelected} onToggle={() => onChange(toggleDomain(data, d.id))}>
                {d.name}
              </Chip>
            );
          })}
        </div>
        {errors.domainConfigs && (
          <p role="alert" className="text-xs text-destructive">
            {errors.domainConfigs}
          </p>
        )}
      </fieldset>

      {ranked.length > 0 && (
        <Card>
          <h3 className="mb-3 text-sm font-medium">Orden de importancia</h3>
          <ol className="space-y-2" aria-label="Prioridades">
            {ranked.map((c, i) => (
              <li key={c.domainId} className="flex items-center gap-3 rounded-md border px-3 py-2">
                <span className="w-6 text-center font-semibold text-primary">{c.priorityRank}</span>
                <span className="flex-1">{nameOf(c.domainId)}</span>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Subir ${nameOf(c.domainId)}`}
                  disabled={i === 0}
                  onClick={() => onChange(moveDomain(data, c.domainId, -1))}
                >
                  <ArrowUp />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Bajar ${nameOf(c.domainId)}`}
                  disabled={i === ranked.length - 1}
                  onClick={() => onChange(moveDomain(data, c.domainId, 1))}
                >
                  <ArrowDown />
                </Button>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <form onSubmit={submit} className="flex items-end gap-2">
        <div className="flex-1">
          <Field label="Añadir un área propia" error={createError}>
            {(id, describedBy) => (
              <Input
                id={id}
                aria-describedby={describedBy}
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="p. ej. Filosofía"
              />
            )}
          </Field>
        </div>
        <Button type="submit" variant="outline" disabled={!name.trim() || createDomain.isPending}>
          <Plus /> Añadir
        </Button>
      </form>
    </div>
  );
}

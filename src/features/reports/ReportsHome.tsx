import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Input, Select } from '@/components/ui/field';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { ReportView } from './ReportView';
import { useAddMilestone, useGenerateReport, useReport, useReportList, useTimeline } from './useReports';

const MONTH_NAMES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function Timeline({ domainName }: { domainName: (id: string | null) => string }) {
  const q = useTimeline();
  const add = useAddMilestone();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [title, setTitle] = useState('');
  return (
    <Card>
      <CardTitle>Línea de tiempo</CardTitle>
      <CardDescription>Hitos derivados de tus registros y los que añadas tú. Los hitos no se editan: se corrigen añadiendo otro.</CardDescription>
      <form
        className="mt-3 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) add.mutate({ occurredOn: date, title }, { onSuccess: () => setTitle('') });
        }}
      >
        <Field label="Fecha">{(id) => <Input id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
        <Field label="Hito personal">{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
        <Button type="submit" disabled={add.isPending || !title.trim()}>Añadir hito</Button>
      </form>
      {add.isError && <p role="alert" className="mt-2 text-sm text-destructive">{add.error.message}</p>}
      <ul className="mt-3 divide-y text-sm">
        {(q.data ?? []).map((e, k) => (
          <li key={`${e.date}-${k}`} className="py-1.5">
            <span className="tabular-nums text-muted-foreground">{e.date}</span> · {e.title}
            {e.domainId ? ` · ${domainName(e.domainId)}` : ''}
            <span className="ml-2 text-xs text-muted-foreground">{e.origin === 'manual' ? 'personal' : 'de tus registros'}</span>
          </li>
        ))}
        {q.data?.length === 0 && <li className="py-1.5 text-muted-foreground">Aún no hay hitos.</li>}
      </ul>
    </Card>
  );
}

/** Monthly and yearly reports (immutable snapshots) and the milestone timeline. */
export function ReportsHome() {
  const profile = useLearningProfile();
  const list = useReportList();
  const generate = useGenerateReport();
  const now = new Date();
  const [kind, setKind] = useState<'monthly' | 'yearly'>('monthly');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [selected, setSelected] = useState<number | null>(null);
  const report = useReport(selected);
  const names = new Map((profile.data?.catalog ?? []).map((d) => [d.id, d.name]));
  const domainName = (id: string | null) => (id ? (names.get(id) ?? id) : 'Sin dominio');

  const skills = new Map((profile.data?.catalog.find((d) => d.id === 'english')?.options ?? []).map((o) => [o.key, o.label]));
  const skillName = (key: string) => skills.get(key) ?? key;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <h1 className="page-title">Informes</h1>
          <p className="text-sm text-muted-foreground">
            Un resumen del mes o del año para guardar. Cada informe queda como estaba; si generas otro del mismo periodo, se guarda aparte.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Tipo">
            {(id) => (
              <Select id={id} value={kind} onChange={(e) => setKind(e.target.value as 'monthly' | 'yearly')}>
                <option value="monthly">Mensual</option>
                <option value="yearly">Anual</option>
              </Select>
            )}
          </Field>
          {kind === 'monthly' && (
            <Field label="Mes">
              {(id) => (
                <Select id={id} value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                  {MONTH_NAMES.map((m, k) => <option key={m} value={k + 1}>{m}</option>)}
                </Select>
              )}
            </Field>
          )}
          <Field label="Año">
            {(id) => <Input id={id} type="number" min={1970} max={9999} value={year} onChange={(e) => setYear(Number(e.target.value))} />}
          </Field>
          <Button
            disabled={generate.isPending}
            onClick={() => generate.mutate({ kind, year, month: kind === 'monthly' ? month : null }, { onSuccess: (r) => setSelected(r.id) })}
          >
            Generar informe
          </Button>
        </div>
      </header>
      {generate.isError && <p role="alert" className="text-sm text-destructive">{generate.error.message}</p>}

      <Card className="print:hidden">
        <CardTitle>Informes guardados</CardTitle>
        {list.data?.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Aún no has generado informes.</p>}
        <ul className="mt-2 divide-y text-sm">
          {(list.data ?? []).map((r) => (
            <li key={r.id} className="flex items-center justify-between py-1.5">
              <span>
                {r.kind === 'monthly' ? 'Mensual' : 'Anual'} · {r.periodStart} a {r.periodEnd}
                <span className="ml-2 text-xs text-muted-foreground">generado {r.generatedAt.slice(0, 16).replace('T', ' ')}</span>
              </span>
              <Button variant="outline" size="sm" onClick={() => setSelected(r.id)}>Ver</Button>
            </li>
          ))}
        </ul>
      </Card>

      {selected !== null && report.isPending && <p className="text-muted-foreground">Cargando…</p>}
      {report.data && (
        <>
          <div className="flex justify-end print:hidden">
            <Button variant="outline" size="sm" onClick={() => window.print()}>Imprimir o guardar como PDF</Button>
          </div>
          <ReportView report={report.data.report} domainName={domainName} skillName={skillName} />
        </>
      )}
      <div className="print:hidden"><Timeline domainName={domainName} /></div>
    </div>
  );
}

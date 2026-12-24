import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import type { Indicator } from '@/lib/ipc/analytics';
import type { Finding, Report } from '@/lib/ipc/reports';
import { IndicatorView } from '@/features/analytics/IndicatorView';

const STATUS_LABELS: Record<string, string> = {
  understanding: 'En comprensión', practiced: 'Practicado', retrieved: 'Recuperado',
  applied: 'Aplicado', consolidating: 'En consolidación', consolidated: 'Consolidado',
};
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** What each rule of the report looks at, in words. */
const RULE_LABELS: Record<string, string> = {
  overdue_reviews: 'repasos vencidos',
  suggest_review_session: 'repasos vencidos',
  plan_completion: 'plan cumplido',
  suggest_lighter_plan: 'plan cumplido',
  domain_inactive: 'actividad por área',
  capture_without_recall: 'tarjetas sin repasar',
  suggest_retrieval: 'tarjetas sin repasar',
  suggest_more_data: 'respuestas suficientes',
  suggest_application: 'uso de lo aprendido',
};
/** Studies behind a suggestion (see the evidence register of the project). */
const REFERENCES: Record<string, string> = {
  'CEPEDA-2006': 'Cepeda y otros (2006)', // Only in reports saved before the rule stopped citing it.
  'ROEDIGER-KARPICKE-2006': 'Roediger y Karpicke (2006)',
};

function FindingList({ items }: { items: Finding[] }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">Nada que señalar.</p>;
  return (
    <ul className="space-y-2 text-sm">
      {items.map((f) => (
        <li key={`${f.ruleId}-${f.domainId ?? ''}`}>
          {f.text}
          <span className="block text-xs text-muted-foreground">
            Regla «{RULE_LABELS[f.ruleId] ?? f.ruleId}»: {f.data}{f.reference ? ` · fuente: ${REFERENCES[f.reference] ?? f.reference}` : ''}
          </span>
        </li>
      ))}
    </ul>
  );
}

function pick(domains: Report['domains'], keys: string[]): { name: string; items: Indicator[] }[] {
  return domains.map((d) => ({
    name: d.domainName,
    items: d.groups.flatMap((g) => g.indicators).filter((i) => keys.includes(i.key)),
  }));
}

function Section({ n, title, children }: { n?: number; title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardTitle>{n ? `${n}. ${title}` : title}</CardTitle>
      <div className="mt-2 space-y-2">{children}</div>
    </Card>
  );
}

function Indicators({ domains, keys, empty }: { domains: Report['domains']; keys: string[]; empty?: string }) {
  const groups = pick(domains, keys);
  return (
    <>
      {groups.map((g) => (
        <div key={g.name}>
          <p className="text-xs font-medium uppercase text-muted-foreground">{g.name}</p>
          <ul className="divide-y">{g.items.map((i) => <IndicatorView key={i.key} i={i} />)}</ul>
        </div>
      ))}
      {groups.length === 0 && empty && <p className="text-sm text-muted-foreground">{empty}</p>}
    </>
  );
}

/** A stored report. Consumption, recall and application are labelled apart; planned and completed are separate. */
interface Props {
  report: Report;
  domainName: (id: string | null) => string;
  /** Label of an English skill. */
  skillName?: (key: string) => string;
}

export function ReportView({ report, domainName, skillName = (k) => k }: Props) {
  const a = report.activity;
  const monthly = report.kind === 'monthly';
  return (
    <div className="space-y-4" data-report-kind={report.kind}>
      <p className="text-sm text-muted-foreground">
        {monthly ? 'Informe mensual' : 'Informe anual'}: {report.periodStart} a {report.periodEnd}. Calculado con tus registros reales; no hay puntuación global.
      </p>

      <Section n={1} title="Actividad de aprendizaje">
        <p className="text-sm">Planificado: {a.planned} · Completado: {a.completed} · Omitido o aplazado: {a.skippedOrDeferred}</p>
        <p className="text-sm">
          Consumo: {a.captured} tarjetas capturadas, {a.videoSessions} sesiones de vídeo · Recuerdo: {a.reviews} repasos ·
          Aplicación: {a.applications} aplicaciones · Sesiones de estudio: {a.focusSessions}
        </p>
      </Section>
      <Section n={2} title="Tiempo por dominio">
        <Indicators domains={report.domains} keys={['focus_minutes', 'video_minutes']} />
      </Section>
      <Section n={3} title="Tarjetas añadidas y tarjetas que avanzaron">
        <p className="text-sm text-muted-foreground">Añadir una tarjeta no es aprenderla. Debajo están las que subieron de estado porque las recordaste o las usaste.</p>
        <Indicators domains={report.domains} keys={['captured']} />
        {report.statusReached.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ninguna tarjeta avanzó de estado en este periodo.</p>
        ) : (
          <ul className="text-sm">
            {report.statusReached.map((s) => (
              <li key={`${s.domainId}-${s.status}`}>{domainName(s.domainId)}: {s.count} en «{STATUS_LABELS[s.status] ?? s.status}»</li>
            ))}
          </ul>
        )}
      </Section>
      <Section n={4} title="Conocimiento retenido">
        <Indicators domains={report.domains} keys={['recall_all', 'recall_long_term']} />
      </Section>
      <Section n={5} title="Repasos completados">
        <Indicators domains={report.domains} keys={['reviews_done', 'review_days']} />
      </Section>
      <Section n={6} title="Habilidades practicadas">
        {report.domains.map((d) => (
          <div key={d.domainId}>
            <p className="text-xs font-medium uppercase text-muted-foreground">{d.domainName}</p>
            {d.practiceByDimension.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin práctica evaluada.</p>
            ) : (
              <ul className="text-sm">
                {d.practiceByDimension.map((p) => (
                  <li key={p.dimensionKey}>{p.label}: {p.comparison.currentSuccesses} correctas de {p.comparison.currentN}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </Section>
      <Section n={7} title="Nuevas aplicaciones">
        {report.applications.length === 0 ? (
          <p className="text-sm text-muted-foreground">No registraste aplicaciones en este periodo.</p>
        ) : (
          <ul className="text-sm">
            {report.applications.map((p) => (
              <li key={`${p.itemId}-${p.occurredOn}-${p.description}`}>{p.occurredOn} · {p.itemTitle} ({domainName(p.domainId)}): {p.description}</li>
            ))}
          </ul>
        )}
      </Section>
      <Section n={8} title="Progreso hacia tus objetivos">
        <p className="text-sm">{report.goals.active} activos · {report.goals.achieved} logrados · {report.goals.paused} en pausa</p>
        {report.goals.achievedInPeriod.map((g) => (
          <p key={g.id} className="text-sm">Logrado en el periodo: {g.title} ({domainName(g.domainId)})</p>
        ))}
      </Section>
      <Section n={9} title="Áreas que requieren atención">
        <FindingList items={report.findings.attention} />
      </Section>
      <Section n={10} title="Sugerencias para el próximo periodo">
        <FindingList items={report.findings.suggestions} />
      </Section>

      {report.yearly && (
        <>
          <Section title="Tarjetas añadidas y conexiones">
            {report.yearly.capturedByMonth.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin tarjetas capturadas este año.</p>
            ) : (
              <ul className="text-sm">
                {report.yearly.capturedByMonth.map((m) => (
                  <li key={`${m.month}-${m.domainId}`}>{MONTHS[m.month - 1]} · {domainName(m.domainId)}: {m.count} tarjetas capturadas</li>
                ))}
              </ul>
            )}
            <p className="text-sm">Conexiones creadas: {report.yearly.connectionsCreated}</p>
          </Section>
          <Section title="Mayores logros de retención">
            <CardDescription>Más días desde el repaso anterior con una respuesta correcta de memoria.</CardDescription>
            {report.yearly.strongestRetention.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin repasos correctos este año.</p>
            ) : (
              <ul className="text-sm">
                {report.yearly.strongestRetention.map((r) => (
                  <li key={r.itemId}>{r.title} ({domainName(r.domainId)}): recordada tras {Math.round(r.intervalDays)} días</li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="Progresión en Inglés">
            <CardDescription>Historial de tus autoevaluaciones CEFR. Es un marco de referencia: la app no mide ni certifica tu nivel.</CardDescription>
            {report.yearly.englishSelfAssessments.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin autoevaluaciones registradas este año.</p>
            ) : (
              <ul className="text-sm">
                {report.yearly.englishSelfAssessments.map((s, k) => (
                  <li key={`${s.date}-${s.skillKey ?? ''}-${k}`}>{s.date}: {s.level}{s.skillKey ? ` (${skillName(s.skillKey)})` : ''}</li>
                ))}
              </ul>
            )}
            <Indicators domains={report.domains.filter((d) => d.domainId === 'english')} keys={['recall_meaning', 'recall_form']} />
          </Section>
          {['history', 'rhetoric', 'humor'].map((id) => {
            const d = report.domains.find((x) => x.domainId === id);
            if (!d) return null;
            const title = id === 'history' ? 'Desarrollo de Historia' : id === 'rhetoric' ? 'Práctica retórica' : 'Portafolio de Humor';
            return (
              <Section key={id} title={title}>
                <Indicators domains={[d]} keys={['captured', 'reviews_done', 'applications', 'focus_minutes']} />
                {id !== 'history' && <p className="text-xs text-muted-foreground">{d.rubricNote}</p>}
              </Section>
            );
          })}
          <Section title="Hitos del año">
            {report.milestones.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin hitos en este periodo.</p>
            ) : (
              <ul className="text-sm">
                {report.milestones.map((m, k) => <li key={`${m.date}-${k}`}>{m.date} · {m.title}</li>)}
              </ul>
            )}
          </Section>
        </>
      )}
    </div>
  );
}

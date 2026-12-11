import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
  /** Name of the screen, shown in the message. */
  label: string;
  /** Leaves the failed screen. Without it only "Reintentar" is offered. */
  onLeave?: () => void;
  leaveLabel?: string;
}

interface State {
  error: Error | null;
}

/**
 * Catches render errors of one screen so the rest of the app (navigation included) keeps working.
 * Data errors from IPC are shown by each screen; this only covers unexpected exceptions.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(`Fallo en ${this.props.label}`, error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const { label, onLeave, leaveLabel = 'Volver' } = this.props;
    return (
      <div role="alert" className="space-y-3 rounded-lg border border-destructive/40 bg-destructive/5 p-5">
        <h2 className="text-base font-semibold">No se pudo mostrar {label}</h2>
        <p className="text-sm text-muted-foreground">
          Ha ocurrido un error inesperado en esta pantalla. Tus datos no se han modificado; puedes reintentar o ir a otra sección.
        </p>
        <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded-md bg-muted p-3 text-xs">{error.message || error.name}</pre>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => this.setState({ error: null })}>
            Reintentar
          </Button>
          {onLeave && (
            <Button size="sm" variant="outline" onClick={onLeave}>
              {leaveLabel}
            </Button>
          )}
        </div>
      </div>
    );
  }
}

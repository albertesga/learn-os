import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { SOURCE_KIND_LABELS, sourceKindSchema } from '@/lib/ipc/knowledge';
import { type LearningSourceInput, type MediaKind } from '@/lib/ipc/sources';
import { emptyVideoSource, pickLocalVideo, videoKindSchema, VIDEO_KIND_LABELS, type VideoSourceInput } from '@/lib/ipc/video';
import { linesToList } from '@/features/knowledge/format';

interface Props {
  initial: LearningSourceInput;
  /** Video data when editing a video source (new videos start empty). */
  initialVideo?: VideoSourceInput;
  errors: Record<string, string>;
  submitting: boolean;
  submitLabel: string;
  /** `video` is set when the source is a video: the caller saves it with the video commands. */
  onSubmit: (input: LearningSourceInput, video: VideoSourceInput | null) => void;
  onCancel: () => void;
}

/** Book, article or video source. Only metadata and the user's own text are stored. */
export function SourceForm({ initial, initialVideo, errors, submitting, submitLabel, onSubmit, onCancel }: Props) {
  const [draft, setDraft] = useState(initial);
  const [concepts, setConcepts] = useState(initial.mainConcepts.join('\n'));
  const [video, setVideo] = useState<VideoSourceInput>(initialVideo ?? { ...emptyVideoSource(), videoKind: videoKindFromMedia(initial.mediaKind) });
  const [pickError, setPickError] = useState<string | null>(null);
  const set = (p: Partial<LearningSourceInput>) => setDraft((d) => ({ ...d, ...p }));
  const setVid = (p: Partial<VideoSourceInput>) => setVideo((v) => ({ ...v, ...p }));
  const isVideo = draft.kind === 'video';
  const isLocal = isVideo && video.location === 'local';

  const pickFile = () => {
    setPickError(null);
    pickLocalVideo()
      .then((path) => path && setVid({ localPath: path }))
      .catch((e: unknown) => setPickError(e instanceof Error ? e.message : 'No se pudo elegir el archivo'));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(
      {
        ...draft,
        title: draft.title.trim(),
        url: isLocal ? '' : draft.url,
        mediaKind: isVideo ? (video.videoKind === 'interview' ? 'other' : video.videoKind) : '',
        mainConcepts: linesToList(concepts),
      },
      isVideo ? { ...video, localPath: isLocal ? video.localPath : '' } : null,
    );
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tipo de fuente">
          {(id) => (
            <Select id={id} value={draft.kind} onChange={(e) => set({ kind: sourceKindSchema.parse(e.target.value) })}>
              {Object.entries(SOURCE_KIND_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {isVideo && (
          <Field label="Tipo de vídeo" error={errors.mediaKind}>
            {(id) => (
              <Select id={id} value={video.videoKind} onChange={(e) => setVid({ videoKind: videoKindSchema.parse(e.target.value) })}>
                {Object.entries(VIDEO_KIND_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        {isVideo && (
          <Field label="Dónde está el vídeo" hint="El vídeo no se copia: solo se guarda el enlace o la ruta">
            {(id, d) => (
              <Select id={id} aria-describedby={d} value={video.location} onChange={(e) => setVid({ location: e.target.value === 'local' ? 'local' : 'web' })}>
                <option value="web">Enlace web</option>
                <option value="local">Archivo en este equipo</option>
              </Select>
            )}
          </Field>
        )}
        <Field label="Título" error={errors.title}>
          {(id) => <Input id={id} value={draft.title} onChange={(e) => set({ title: e.target.value })} />}
        </Field>
        <Field label="Autor">{(id) => <Input id={id} value={draft.author} onChange={(e) => set({ author: e.target.value })} />}</Field>
        {isLocal ? (
          <Field label="Archivo de vídeo" hint="mp4, m4v, mov o webm" error={errors.localPath ?? pickError ?? undefined}>
            {(id, d) => (
              <div className="flex gap-2">
                <Input id={id} aria-describedby={d} readOnly value={video.localPath} placeholder="Ningún archivo elegido" />
                <Button variant="outline" onClick={pickFile}>
                  Elegir archivo…
                </Button>
              </div>
            )}
          </Field>
        ) : (
          <Field label="URL" hint="Se guarda como texto; la app no descarga el contenido" error={errors.url}>
            {(id, d) => <Input id={id} aria-describedby={d} type="url" value={draft.url} onChange={(e) => set({ url: e.target.value })} />}
          </Field>
        )}
        {isVideo && (
          <Field label="Duración" hint="h:mm:ss, opcional" error={errors.duration}>
            {(id, d) => <Input id={id} aria-describedby={d} value={video.duration} onChange={(e) => setVid({ duration: e.target.value })} />}
          </Field>
        )}
        {isVideo && (
          <Field label="Idioma" hint="Por ejemplo es o en-GB, opcional" error={errors.language}>
            {(id, d) => <Input id={id} aria-describedby={d} value={video.language} onChange={(e) => setVid({ language: e.target.value })} />}
          </Field>
        )}
        <Field label={isVideo ? 'Canal o plataforma' : 'Editorial o medio'}>
          {(id) => <Input id={id} value={draft.publisher} onChange={(e) => set({ publisher: e.target.value })} />}
        </Field>
        <Field label="Fecha de publicación">
          {(id) => <Input id={id} value={draft.publishedOn} onChange={(e) => set({ publishedOn: e.target.value })} />}
        </Field>
        <Field label="Notas de fiabilidad">
          {(id) => <Input id={id} value={draft.reliabilityNotes} onChange={(e) => set({ reliabilityNotes: e.target.value })} />}
        </Field>
      </div>
      <Field label="Resumen con tus palabras" error={errors.summary}>
        {(id) => <Textarea id={id} value={draft.summary} onChange={(e) => set({ summary: e.target.value })} />}
      </Field>
      <Field label="Conceptos principales" hint="Uno por línea" error={Object.entries(errors).find(([k]) => k.startsWith('mainConcepts'))?.[1]}>
        {(id, d) => <Textarea id={id} aria-describedby={d} value={concepts} onChange={(e) => setConcepts(e.target.value)} />}
      </Field>
      <Field label="Notas personales">
        {(id) => <Textarea id={id} value={draft.personalNotes} onChange={(e) => set({ personalNotes: e.target.value })} />}
      </Field>
      <div className="flex gap-2">
        <Button type="submit" disabled={submitting}>
          {submitLabel}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

const videoKindFromMedia = (m: MediaKind) => (m === '' ? 'other' : m);

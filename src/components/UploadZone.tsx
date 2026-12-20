import { AlertTriangle, FolderOpen, Image as ImageIcon, Loader2, Play, Trash2, UploadCloud } from 'lucide-react';
import type { PersistentProjectSummary } from '../utils/projectStorage';

interface EmptyStateProps {
  onUploadClick: () => void;
  fileName: string | null;
  recentProjects?: PersistentProjectSummary[];
  recentProjectsLoading?: boolean;
  onOpenRecentProject?: (entry: PersistentProjectSummary) => void;
  onDeleteRecentProject?: (entry: PersistentProjectSummary) => void;
  onRelinkRecentProject?: (entry: PersistentProjectSummary) => void;
  isOpeningProject?: boolean;
  language?: 'es' | 'en';
  isElectron?: boolean;
}

export default function UploadZone({
  onUploadClick,
  fileName,
  recentProjects = [],
  recentProjectsLoading = false,
  onOpenRecentProject,
  onDeleteRecentProject,
  onRelinkRecentProject,
  isOpeningProject = false,
  language = 'es',
  isElectron = false,
}: EmptyStateProps) {
  const es = language === 'es';
  const showRecentSection = recentProjectsLoading || recentProjects.length > 0;

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-6 overflow-y-auto px-6 py-8 text-center">
      <div className="flex flex-col items-center gap-5">
        <div className="animate-float-slow flex h-20 w-20 items-center justify-center rounded-3xl border border-neon-purple/40 bg-night-800 shadow-neon">
          <UploadCloud className="h-10 w-10 text-neon-violet" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            {fileName ? '¡Video cargado!' : es ? 'Sube tu video' : 'Upload your video'}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-gray-400">
            {fileName
              ? 'Pulsa reproducir y elige efectos en el panel izquierdo para verlos en vivo.'
              : es
                ? 'Selecciona un archivo MP4, WebM o MOV desde tu computadora para aplicar efectos automáticos en tiempo real.'
                : 'Select an MP4, WebM or MOV file from your computer to apply automatic VFX in real time.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onUploadClick}
          className="rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-8 py-3.5 font-display text-base font-semibold text-white shadow-neon transition hover:scale-[1.03] hover:shadow-neon"
        >
          {es ? 'Subir archivo de video' : 'Upload video file'}
        </button>
        <p className="text-xs text-gray-500">
          {isElectron
            ? (es ? 'Guardado permanente en Documentos/AutoFX Projects/' : 'Permanent storage in Documents/AutoFX Projects/')
            : (es ? 'Formatos: MP4, WebM, MOV · Persistencia local en IndexedDB' : 'Formats: MP4, WebM, MOV · Saved locally in IndexedDB')}
        </p>
      </div>

      {showRecentSection && (
        <section
          aria-labelledby="home-recent-projects-title"
          className="w-full max-w-3xl rounded-2xl border border-night-700 bg-night-900/80 p-4 text-left shadow-xl"
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4 text-neon-cyan" />
              <h3 id="home-recent-projects-title" className="text-sm font-semibold text-white">
                {es ? 'Proyectos Recientes' : 'Recent Projects'}
              </h3>
            </div>
            <span className="rounded border border-night-600 bg-night-850 px-2 py-0.5 text-[10px] font-medium text-gray-400">
              {recentProjects.length}
            </span>
          </div>

          {recentProjectsLoading ? (
            <div className="flex items-center gap-2 rounded-lg border border-night-700 bg-night-850 px-3 py-4 text-xs text-gray-400">
              <Loader2 className="h-4 w-4 animate-spin text-neon-cyan" />
              {es ? 'Cargando proyectos guardados…' : 'Loading saved projects…'}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recentProjects.map((entry) => (
                <article
                  key={entry.id}
                  className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-night-700 bg-night-850 transition hover:border-neon-cyan/50"
                >
                  <div className="relative flex h-24 w-full items-center justify-center overflow-hidden bg-night-950">
                    {entry.thumbnail ? (
                      <img src={entry.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-gray-600" />
                    )}
                    {entry.videoMissing && (
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-amber-950/90 px-2 py-0.5 text-[10px] font-semibold text-amber-200 border border-amber-500/40">
                        <AlertTriangle className="h-3 w-3" />
                        {es ? 'Video movido' : 'Missing video'}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-gray-100" title={entry.name}>
                        {entry.name}
                      </p>
                      <p className="mt-0.5 text-[10px] text-gray-500">
                        {new Date(entry.savedAt).toLocaleDateString(es ? 'es' : 'en')} ·{' '}
                        {new Date(entry.savedAt).toLocaleTimeString(es ? 'es' : 'en', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <div className="mt-auto flex items-center gap-1.5">
                      {entry.videoMissing ? (
                        <button
                          type="button"
                          disabled={isOpeningProject}
                          onClick={() => onRelinkRecentProject?.(entry)}
                          className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-100 transition hover:bg-amber-500/25 disabled:opacity-50"
                        >
                          <AlertTriangle className="h-3 w-3" />
                          {es ? 'Relocalizar video' : 'Relink video'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isOpeningProject}
                          onClick={() => onOpenRecentProject?.(entry)}
                          className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-neon-purple/80 to-neon-blue/80 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:from-neon-purple hover:to-neon-blue disabled:opacity-50"
                        >
                          <Play className="h-3 w-3" />
                          {es ? 'Continuar Editando' : 'Continue Editing'}
                        </button>
                      )}
                      {onDeleteRecentProject && (
                        <button
                          type="button"
                          disabled={isOpeningProject}
                          onClick={() => onDeleteRecentProject(entry)}
                          title={es ? 'Eliminar proyecto' : 'Delete project'}
                          aria-label={es ? `Eliminar ${entry.name}` : `Delete ${entry.name}`}
                          className="rounded-lg border border-night-600 p-1.5 text-gray-500 transition hover:border-red-500/50 hover:bg-red-950/40 hover:text-red-300 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

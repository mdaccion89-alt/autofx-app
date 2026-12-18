import { Clapperboard, Upload, Download, Loader2, Save, FolderOpen } from 'lucide-react';

export type ExportResolution = '720p' | '1080p' | '4k';

interface HeaderProps {
  onUploadClick: () => void;
  onSaveProject: () => void;
  onOpenProject: () => void;
  isProjectBusy: boolean;
  canSaveProject: boolean;
  onExportClick: () => void;
  hasVideo: boolean;
  isExporting: boolean;
  exportResolution: ExportResolution;
  onExportResolutionChange: (resolution: ExportResolution) => void;
}

export default function Header({
  onUploadClick,
  onSaveProject,
  onOpenProject,
  isProjectBusy,
  canSaveProject,
  onExportClick,
  hasVideo,
  isExporting,
  exportResolution,
  onExportResolutionChange,
}: HeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-night-700 bg-night-900/80 px-4 py-3 backdrop-blur-md md:px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue shadow-neon-sm">
          <Clapperboard className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight text-white">
            Auto<span className="bg-gradient-to-r from-neon-violet to-neon-blue bg-clip-text text-transparent">FX</span>
          </h1>
          <p className="text-[11px] text-gray-400">Editor de video automático</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onSaveProject}
          disabled={!canSaveProject || isProjectBusy}
          title="Guardar Proyecto"
          aria-label="Guardar Proyecto"
          className="flex items-center gap-2 rounded-lg border border-night-600 bg-night-800 px-3 py-2 text-sm font-medium text-gray-200 transition hover:border-neon-cyan/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 md:px-4"
        >
          <Save className="h-4 w-4" />
          <span className="hidden sm:inline">Guardar Proyecto</span>
        </button>
        <button
          type="button"
          onClick={onOpenProject}
          disabled={isProjectBusy}
          title="Abrir Proyecto"
          aria-label="Abrir Proyecto"
          className="flex items-center gap-2 rounded-lg border border-night-600 bg-night-800 px-3 py-2 text-sm font-medium text-gray-200 transition hover:border-neon-purple/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 md:px-4"
        >
          <FolderOpen className="h-4 w-4" />
          <span className="hidden sm:inline">Abrir Proyecto</span>
        </button>
        <button
          type="button"
          onClick={onUploadClick}
          disabled={isProjectBusy}
          className="flex items-center gap-2 rounded-lg border border-night-600 bg-night-800 px-3 py-2 text-sm font-medium text-gray-200 transition hover:border-neon-purple/60 hover:text-white md:px-4"
        >
          <Upload className="h-4 w-4" />
          <span className="hidden sm:inline">Subir video</span>
        </button>
        <select
          value={exportResolution}
          onChange={(event) => onExportResolutionChange(event.target.value as ExportResolution)}
          disabled={isProjectBusy}
          aria-label="Resolución de exportación"
          className="max-w-32 rounded-lg border border-night-600 bg-night-800 px-2 py-2 text-xs text-gray-200 outline-none focus:border-neon-blue disabled:opacity-50 sm:max-w-none sm:px-3 sm:text-sm"
        >
          <option value="720p">720p HD</option>
          <option value="1080p">1080p Full HD</option>
          <option value="4k">4K Ultra HD</option>
        </select>
        <button
          type="button"
          onClick={onExportClick}
          disabled={!hasVideo || isProjectBusy}
          className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-neon-purple to-neon-blue px-3 py-2 text-sm font-semibold text-white shadow-neon-sm transition enabled:hover:shadow-neon disabled:cursor-not-allowed disabled:opacity-40 md:px-4"
        >
          {isExporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">
            {isExporting ? 'Exportando…' : 'Exportar Video'}
          </span>
        </button>
      </div>
    </header>
  );
}

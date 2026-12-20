import { Clapperboard, Upload, Download, Loader2, Save, FolderOpen, Crop, Settings, RefreshCw, Minus, Maximize2, X as CloseIcon } from 'lucide-react';

interface HeaderProps {
  onUploadClick: () => void;
  onFormatClick: () => void;
  onSettingsClick: () => void;
  language: 'es' | 'en';
  onSaveProject: () => void;
  onOpenProject: () => void;
  isProjectBusy: boolean;
  canSaveProject: boolean;
  onExportClick: () => void;
  hasVideo: boolean;
  isExporting: boolean;
  updateReady: boolean;
  onRestartAndUpdate: () => void;
}

export default function Header({
  onUploadClick,
  onFormatClick,
  onSettingsClick,
  language,
  onSaveProject,
  onOpenProject,
  isProjectBusy,
  canSaveProject,
  onExportClick,
  hasVideo,
  isExporting,
  updateReady,
  onRestartAndUpdate,
}: HeaderProps) {
  return (
    <header className="electron-titlebar flex items-center justify-between gap-4 border-b border-night-700 bg-night-900/80 px-4 py-2 backdrop-blur-md md:px-5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue shadow-neon-sm">
          <Clapperboard className="h-4.5 w-4.5 text-white" />
        </div>
        <div>
          <div className="flex items-baseline gap-2">
            <h1 className="font-display text-xl font-bold tracking-tight text-white">
              Auto<span className="bg-gradient-to-r from-neon-violet to-neon-blue bg-clip-text text-transparent">FX</span>
            </h1>
            <span className="font-mono text-[10px] font-medium text-gray-500">v1.8.0</span>
          </div>
          <p className="text-[11px] text-gray-400">Editor de video automático</p>
        </div>
      </div>

      <div className="electron-no-drag flex items-center gap-3">
        <button
          type="button"
          onClick={onSettingsClick}
          className="flex items-center gap-2 rounded-lg border border-night-600 bg-night-800 px-3 py-2 text-sm font-medium text-gray-200 transition hover:border-neon-cyan/60 hover:text-white md:px-4"
          title={language === 'es' ? 'Ajustes' : 'Settings'}
          aria-label={language === 'es' ? 'Ajustes' : 'Settings'}
        >
          <Settings className="h-4 w-4" />
          <span className="hidden sm:inline">{language === 'es' ? 'Ajustes' : 'Settings'}</span>
        </button>
        {updateReady && (
          <button
            type="button"
            onClick={onRestartAndUpdate}
            className="flex items-center gap-2 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-sm font-semibold text-emerald-200 transition hover:border-emerald-300 hover:bg-emerald-500/25 hover:text-white"
            title="Actualización lista — Reiniciar y Actualizar"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Actualización lista — Reiniciar y Actualizar</span>
          </button>
        )}
        <button
          type="button"
          onClick={onFormatClick}
          className="flex items-center gap-2 rounded-lg border border-night-600 bg-night-800 px-3 py-2 text-sm font-medium text-gray-200 transition hover:border-neon-violet/60 hover:text-white md:px-4"
          title={language === 'es' ? 'Nuevo Proyecto / Formato' : 'New Project / Format'}
        >
          <Crop className="h-4 w-4" />
          <span className="hidden lg:inline">{language === 'es' ? 'Nuevo Proyecto / Formato' : 'New Project / Format'}</span>
          <span className="lg:hidden">{language === 'es' ? 'Formato' : 'Format'}</span>
        </button>
        <button
          type="button"
          onClick={onSaveProject}
          disabled={!canSaveProject || isProjectBusy}
          title={language === 'es' ? 'Guardar Proyecto (Ctrl+S)' : 'Save Project (Ctrl+S)'}
          aria-label={language === 'es' ? 'Guardar Proyecto' : 'Save Project'}
          className="flex items-center gap-2 rounded-lg border border-night-600 bg-night-800 px-3 py-2 text-sm font-medium text-gray-200 transition hover:border-neon-cyan/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 md:px-4"
        >
          <Save className="h-4 w-4" />
          <span className="hidden sm:inline">{language === 'es' ? 'Guardar Proyecto' : 'Save Project'}</span>
          <kbd className="hidden rounded border border-night-600 px-1 py-0.5 text-[9px] text-gray-500 xl:inline">Ctrl+S</kbd>
        </button>
        <button
          type="button"
          onClick={onOpenProject}
          disabled={isProjectBusy}
          title={language === 'es' ? 'Abrir Proyecto' : 'Open Project'}
          aria-label={language === 'es' ? 'Abrir Proyecto' : 'Open Project'}
          className="flex items-center gap-2 rounded-lg border border-night-600 bg-night-800 px-3 py-2 text-sm font-medium text-gray-200 transition hover:border-neon-purple/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 md:px-4"
        >
          <FolderOpen className="h-4 w-4" />
          <span className="hidden sm:inline">{language === 'es' ? 'Abrir Proyecto' : 'Open Project'}</span>
        </button>
        <button
          type="button"
          onClick={onUploadClick}
          disabled={isProjectBusy}
          className="flex items-center gap-2 rounded-lg border border-night-600 bg-night-800 px-3 py-2 text-sm font-medium text-gray-200 transition hover:border-neon-purple/60 hover:text-white md:px-4"
        >
          <Upload className="h-4 w-4" />
          <span className="hidden sm:inline">{language === 'es' ? 'Subir video' : 'Upload video'}</span>
        </button>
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
        {window.autoFxWindow && <div className="ml-1 flex flex-shrink-0 items-center gap-1 border-l border-night-700 pl-2">
          <button type="button" onClick={() => void window.autoFxWindow?.minimize()} aria-label="Minimizar ventana" title="Minimizar" className="electron-no-drag flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition hover:bg-white/10 hover:text-white">
            <Minus className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => void window.autoFxWindow?.toggleMaximize()} aria-label="Maximizar o restaurar ventana" title="Maximizar / Restaurar" className="electron-no-drag flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition hover:bg-white/10 hover:text-white">
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => void window.autoFxWindow?.close()} aria-label="Cerrar ventana" title="Cerrar" className="electron-no-drag flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition hover:bg-red-500/80 hover:text-white">
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>}
      </div>
    </header>
  );
}

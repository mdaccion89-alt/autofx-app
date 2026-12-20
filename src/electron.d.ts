export {};

declare global {
  interface AutoFxUpdateStatus {
    state: 'idle' | 'checking' | 'downloading' | 'ready';
    progress: number;
    version?: string;
    transferred?: number;
    total?: number;
  }

  interface AutoFxDiskProjectSummary {
    id: string;
    name: string;
    thumbnail: string;
    savedAt: number;
    videoPath: string;
    videoName: string;
    duration: number;
    videoMissing: boolean;
  }

  interface AutoFxDiskProjectRecord extends AutoFxDiskProjectSummary {
    mediaUrl: string;
    project: unknown;
  }

  interface AutoFxOpenVideoResult {
    canceled: boolean;
    filePath: string;
    name: string;
    size: number;
    mediaUrl: string;
  }

  interface Window {
    autoFxUpdater?: {
      onUpdateReady: (callback: (update: { version: string }) => void) => () => void;
      onUpdateState: (callback: (update: AutoFxUpdateStatus) => void) => () => void;
      restartAndInstall: () => Promise<boolean>;
      getUpdateStatus: () => Promise<AutoFxUpdateStatus | null>;
    };
    autoFxWindow?: {
      minimize: () => Promise<void>;
      toggleMaximize: () => Promise<boolean>;
      close: () => Promise<void>;
    };
    autoFxProjects?: {
      saveProject: (payload: {
        id: string;
        name: string;
        thumbnail: string;
        savedAt: number;
        videoPath: string;
        videoName: string;
        duration: number;
        project: unknown;
      }) => Promise<{ ok: boolean; id: string; savedAt: number; filePath: string; projectsDir: string }>;
      listProjects: () => Promise<AutoFxDiskProjectSummary[]>;
      loadProject: (id: string) => Promise<AutoFxDiskProjectRecord | null>;
      deleteProject: (id: string) => Promise<{ ok: boolean; id: string }>;
      openVideoDialog: () => Promise<AutoFxOpenVideoResult>;
      getPathForFile: (file: File) => string;
      buildMediaUrl: (filePath: string) => string;
    };
  }
}

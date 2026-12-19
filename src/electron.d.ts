export {};

declare global {
  interface AutoFxUpdateStatus {
    state: 'idle' | 'checking' | 'downloading' | 'ready';
    progress: number;
    version?: string;
    transferred?: number;
    total?: number;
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
  }
}

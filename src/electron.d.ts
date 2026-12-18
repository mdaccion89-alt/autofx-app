export {};

declare global {
  interface Window {
    autoFxUpdater?: {
      onUpdateReady: (callback: (update: { version: string }) => void) => () => void;
      restartAndInstall: () => Promise<boolean>;
      getUpdateStatus: () => Promise<{ version: string } | null>;
    };
  }
}

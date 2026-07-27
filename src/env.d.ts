/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DEV_WORKER_URL?: string;
  readonly VITE_STUDY_MODE?: string;
  readonly VITE_WORKER_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

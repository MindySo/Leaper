/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  readonly VITE_OAUTH_BASE_URL: string
  readonly VITE_GOOGLE_OAUTH_URL: string
  readonly VITE_CHANNEL_CONNECT_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

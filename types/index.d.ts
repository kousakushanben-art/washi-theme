export type Meter = { label: string; percent: number; resetsAt?: string }

declare module 'claude-code' {
  interface PluginState {
    'washi-theme': { meters: Meter[]; warned: string[]; preview: number | null }
  }
}

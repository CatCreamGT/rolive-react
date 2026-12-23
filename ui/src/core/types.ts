/* Location: ui/src/core/types.ts */
export interface GameAction { id: string; label: string; default: { gift: string; minDiamonds: number } }
export interface GameSetting {
  id: string; label: string; hint: string; type: 'number' | 'boolean' | 'select';
  default: number | boolean | string; min?: number; max?: number; step?: number; options?: { value: string; label: string }[];
}
export type GameValues = Record<string, number | boolean | string>;
export interface Game {
  id: string; name: string; description: string; version: string; type: 'web' | 'roblox';
  capabilities?: { voicePresets?: string[] }; url?: string; entry?: string; thumb?: string; aspect?: string; tags?: string[]; actions: GameAction[]; settings?: GameSetting[]; locked?: boolean;
}
export interface Row { gift: string; minDiamonds: number; enabled: boolean }
export type Mappings = Record<string, Record<string, Row>>;
export interface AiForm { provider: string; model: string; endpoint: string; apiKey: string }
export interface AppSettings {
  tiktok: { username: string; hasSignApiKey: boolean };
  ai: { provider: string; model: string; endpoint: string; hasApiKey: boolean };
  mapping: Mappings;
  voice: VoiceSettings;
  gameSettings?: Record<string, GameValues>;
}
export interface VoiceSettings { lang: 'id' | 'en'; roles?: Record<string, string>; fallback?: boolean }
export interface VoiceCatalog {
  presets: { id: string; lang: 'id' | 'en'; label: string }[];
  roles: { id: string; label: string; labelEn?: string; defs: Partial<Record<'id' | 'en', string>> }[];
}
export type SettingsPatch = { ai?: AiForm; mapping?: Mappings; tiktok?: { signApiKey: string }; voice?: VoiceSettings; gameSettings?: Record<string, GameValues> };
export interface UpdateState {
  status: 'unsupported' | 'idle' | 'checking' | 'downloading' | 'ready' | 'latest' | 'error';
  version: string; percent: number; notes: string; error: string;
}
export interface License { signedIn: boolean; email: string; active: boolean; plan: '' | 'monthly' | 'yearly'; expiresAt: number }
export interface AppData { license: License; version: string; games: Game[]; settings: AppSettings; update: UpdateState; voiceCatalog: VoiceCatalog }
export interface Status { tiktok?: { state?: string; detail?: string; username?: string; viewers?: number } }
export type LiveEvent = { sender: string } & (
  | { type: 'chat'; message: string }
  | { type: 'gift'; giftName: string; count: number }
  | { type: 'follow' }
  | { type: 'like'; count: number }
);
export type FeedItem = LiveEvent & { key: number };
export type ServerMessage =
  | { t: 'status'; status: Status }
  | { t: 'event'; ev: LiveEvent }
  | { t: 'update'; update: Partial<UpdateState> }
  | { t: 'license' };
export type Run = (task: () => Promise<unknown>) => Promise<unknown>;
export type Save = (patch: SettingsPatch) => Promise<unknown>;

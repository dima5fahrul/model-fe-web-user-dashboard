// Shared bits of Smart Routing (CMS page and user pages). The gateway stays the authority on every rule.

// Chat models only: embedding, reranker, image and audio models cannot answer a message (same pattern as the gateway).
export const NON_CHAT = /embed|bge-|rerank|seedream|image|tts|whisper/i;
export const EMBED_LIKE = /embed|bge-/i;

export interface SmartSettings {
  enabled: boolean;
  embedding_source: "provider" | "ollama" | "keyword";
  embedding_provider_id: string | null;
  embedding_model: string;
  fallback_tier_id: string | null;
  min_confidence: number;
  session_aware: boolean;
  session_aware_window_hours: number;
}
export interface SmartTier { id: string; name: string; rank: number; description: string; phrase_count: number }
export interface SmartClassEntry { tier_id: string; model_id: string; external_model_id: string; display_name: string; provider_name: string; usable: boolean }
export interface SmartClass { id: string; name: string; description: string; is_default: boolean; entries: SmartClassEntry[]; keys_count: number }
export interface SmartOverview { settings: SmartSettings; tiers: SmartTier[]; classes: SmartClass[]; index: { phrases: number; embedded: number } }
export interface SmartPhrase { id: string; tier_id: string; tier_name: string; phrase_text: string; embedded: boolean }

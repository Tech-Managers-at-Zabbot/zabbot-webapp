/** STAGING Pàrà reference approval list. The rejected legacy maleVoice URLs
 * remain in Neon only for rollback; they must never be selected for practice.
 * Stable reference UUIDs are used instead of mutable word spellings.
 */
export type ParaReferenceVoice = "maleVoice" | "femaleVoice";
export const FEMALE_ONLY_REFERENCE_IDS: ReadonlySet<string> = new Set([
  "6e260b49-089e-4932-bb92-27a7cb97fdb9", // Blood
  "d0df27ba-a5c8-4992-93c8-8546ad24888e", // Chest
  "59e722e7-c4ca-42ca-bab8-10af3840497e", // Hat
  "51f7cc31-3a8a-4393-8f10-6ef2a91ad6d8", // Language
  "e790658f-0e72-46f0-a1ea-c766c3135427", // Nine
  "9d55aed8-088a-4cd9-a2eb-658e1298abd2", // Shoes
]);

export function selectParaReferenceVoice(id: string, random = Math.random()): ParaReferenceVoice {
  if (FEMALE_ONLY_REFERENCE_IDS.has(id)) return "femaleVoice";
  return random < 0.5 ? "maleVoice" : "femaleVoice";
}

type SpeechBubbleSettings = {
  enabled: boolean;
  message: string;
  durationSeconds: number;
  chance: number;
};

const visitorNames = ["santa", "elf", "together", "reindeer", "snowman", "traveler", "krampus", "carolers", "santa-krampus", "yeti", "mrs-claus", "santa-mrs-claus", "snowman-yeti", "krampus-yeti", "scrooge", "handyman", "child", "nutcracker"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseVisitorSettings(json: string): Record<string, { speechBubble: SpeechBubbleSettings }> {
  const parsed: unknown = JSON.parse(json);
  if (!isRecord(parsed) || !isRecord(parsed.visitors)) {
    throw new Error("Visitor settings must contain a visitors object.");
  }

  const settings: Record<string, { speechBubble: SpeechBubbleSettings }> = {};
  for (const name of visitorNames) {
    const visitor = parsed.visitors[name];
    if (!isRecord(visitor) || !isRecord(visitor.speechBubble)) {
      throw new Error(`Missing speech bubble settings for ${name}.`);
    }
    const { enabled, message, durationSeconds, chance } = visitor.speechBubble;
    if (
      typeof enabled !== "boolean" ||
      typeof message !== "string" ||
      Array.from(message).length > 36 ||
      /\p{Cc}/u.test(message) ||
      (enabled && message.trim().length === 0) ||
      typeof durationSeconds !== "number" ||
      !Number.isFinite(durationSeconds) ||
      durationSeconds <= 0 ||
      typeof chance !== "number" ||
      !Number.isInteger(chance) ||
      chance < 0 ||
      chance > 100
    ) {
      throw new Error(`Invalid speech bubble settings for ${name}.`);
    }
    settings[name] = { speechBubble: { enabled, message, durationSeconds, chance } };
  }
  return settings;
}

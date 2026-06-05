export function formatUserPayload(payload: Record<string, unknown>): string {
  if (payload.value != null && typeof payload.value === 'string') {
    return payload.value;
  }
  if (Array.isArray(payload.tokens)) {
    return (payload.tokens as string[]).join(' ');
  }
  if (Array.isArray(payload.items)) {
    return (payload.items as string[]).join(', ');
  }
  const essayKeys = ['intro', 'theses', 'arguments', 'conclusion'] as const;
  if (essayKeys.some((k) => payload[k])) {
    return essayKeys
      .map((k) => {
        const text = String(payload[k] || '').trim();
        if (!text) return '';
        const preview = text.length > 120 ? `${text.slice(0, 120)}…` : text;
        return `${k}: ${preview}`;
      })
      .filter(Boolean)
      .join('\n');
  }
  return Object.entries(payload)
    .map(([k, v]) => `${k}: ${String(v)}`)
    .join(' · ');
}

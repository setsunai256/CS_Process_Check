import { useEffect } from 'react';

const PREFIX = 'processcheck-essay-draft';

export function essayDraftKey(taskId: string, stepIndex: number) {
  return `${PREFIX}:${taskId}:${stepIndex}`;
}

export function loadEssayDraft(taskId: string, stepIndex: number): Record<string, string> | null {
  try {
    const raw = localStorage.getItem(essayDraftKey(taskId, stepIndex));
    return raw ? (JSON.parse(raw) as Record<string, string>) : null;
  } catch {
    return null;
  }
}

export function saveEssayDraft(
  taskId: string,
  stepIndex: number,
  fields: Record<string, string>,
) {
  localStorage.setItem(
    essayDraftKey(taskId, stepIndex),
    JSON.stringify({
      intro: fields.intro || '',
      theses: fields.theses || '',
      arguments: fields.arguments || '',
      conclusion: fields.conclusion || '',
    }),
  );
}

export function clearEssayDraft(taskId: string, stepIndex: number) {
  localStorage.removeItem(essayDraftKey(taskId, stepIndex));
}

export function useEssayDraftAutosave(
  taskId: string | undefined,
  stepIndex: number,
  enabled: boolean,
  fields: Record<string, string>,
) {
  useEffect(() => {
    if (!taskId || !enabled) return;
    const t = window.setTimeout(() => {
      saveEssayDraft(taskId, stepIndex, fields);
    }, 400);
    return () => window.clearTimeout(t);
  }, [taskId, stepIndex, enabled, fields]);
}

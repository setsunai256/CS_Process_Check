import { useState } from 'react';
import { postJson } from '../api/client';

export type SubmitResult = {
  accuracy_score: number;
  independence_score: number;
  final_score: number;
  effective_score?: number;
  grade: number;
  flags: string[];
};

export function useSubmitAssignment() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function submit(): Promise<SubmitResult | null> {
    setSubmitting(true);
    setError('');
    try {
      return await postJson<SubmitResult>('/api/assignment/submit', {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка завершения');
      return null;
    } finally {
      setSubmitting(false);
    }
  }

  return { submit, submitting, error, clearError: () => setError('') };
}

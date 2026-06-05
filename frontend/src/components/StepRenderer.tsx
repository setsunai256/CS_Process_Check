import { useEffect, useMemo, useState } from 'react';
import { loadEssayDraft, useEssayDraftAutosave } from '../hooks/useEssayDraft';
import type { CurrentStep, StepSubmissions } from '../types';

type Props = {
  step: CurrentStep;
  taskId?: string;
  stepSubmissions?: StepSubmissions;
  onSubmit: (payload: Record<string, unknown>, secondsSpent: number) => Promise<void>;
  onTelemetry: (eventType: string, payload?: Record<string, unknown>) => void;
  disabled?: boolean;
};

// ---------------------------------------------------------------------------
// Счётчик слов для эссе
// ---------------------------------------------------------------------------
function wordCount(text: string): number {
  return text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
}

function EssayWordCount({ sections }: { sections: Record<string, string> }) {
  const total = Object.values(sections).reduce((acc, s) => acc + wordCount(s), 0);
  const MIN = 90;
  const color = total >= MIN ? 'var(--success)' : 'var(--c-main)';
  return (
    <p className="word-count" style={{ color }}>
      Слов: {total} / {MIN} минимум
    </p>
  );
}

// ---------------------------------------------------------------------------
// Главный компонент
// ---------------------------------------------------------------------------
export default function StepRenderer({
  step,
  taskId,
  stepSubmissions,
  onSubmit,
  onTelemetry,
  disabled,
}: Props) {
  const [fields, setFields] = useState<Record<string, string>>({});
  const [tokens, setTokens] = useState<string[]>([]);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [draftHint, setDraftHint] = useState(false);

  const isEssay = step.input_type === 'essay';
  useEssayDraftAutosave(taskId, step.index, isEssay && Boolean(taskId), fields);

  useEffect(() => {
    setTokens([]);
    setStartedAt(Date.now());
    if (isEssay && taskId) {
      const draft = loadEssayDraft(taskId, step.index);
      setFields(draft || {});
      setDraftHint(Boolean(draft));
    } else {
      setFields({});
      setDraftHint(false);
    }
  }, [step.index, step.input_type, taskId, isEssay]);

  function upd(name: string, value: string) {
    setFields((prev) => ({ ...prev, [name]: value }));
  }

  // Формируем payload в зависимости от типа шага
  const payload = useMemo(() => {
    switch (step.input_type) {
      case 'choice':
        return { value: fields.value };
      case 'token_order':
        return { tokens };
      case 'sequence':
        return {
          items: (fields.items || '')
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean),
        };
      case 'split':
        return { left: fields.left || '', right: fields.right || '' };
      case 'code_map':
        return { code_map: fields.code_map || '' };
      case 'essay':
        return {
          intro: fields.intro || '',
          theses: fields.theses || '',
          arguments: fields.arguments || '',
          conclusion: fields.conclusion || '',
        };
      default:
        return fields;
    }
  }, [fields, tokens, step.input_type]);

  async function submit() {
    setBusy(true);
    try {
      await onSubmit(payload, (Date.now() - startedAt) / 1000);
    } finally {
      setBusy(false);
    }
  }

  // Удаление одного токена по индексу
  function removeToken(idx: number) {
    setTokens((prev) => prev.filter((_, i) => i !== idx));
  }

  return (
    <section
      className="task-step"
      onPaste={() => onTelemetry('paste', { step_index: step.index })}
      onBlur={() => onTelemetry('blur', { step_index: step.index })}
    >
      <div className="step-badge">Шаг {step.index + 1}</div>
      {stepSubmissions && (
        <p className={`attempts-pill ${stepSubmissions.exhausted ? 'exhausted' : ''}`}>
          Попыток: {stepSubmissions.used} / {stepSubmissions.max}
          {!stepSubmissions.exhausted && ` · осталось ${stepSubmissions.remaining}`}
        </p>
      )}
      <h2>{step.title}</h2>
      <p className="muted">{step.description}</p>

      {/* --- Выбор алгоритма --- */}
      {step.input_type === 'choice' && (
        <div className="choice-grid">
          {step.choices?.map((c) => (
            <label key={c.value} className={`choice ${fields.value === c.value ? 'active' : ''}`}>
              <input
                type="radio"
                name="value"
                value={c.value}
                onChange={(e) => upd('value', e.target.value)}
              />
              <span>{c.label}</span>
            </label>
          ))}
        </div>
      )}

      {/* --- Поля ввода --- */}
      {step.input_type === 'fields' && (
        <div className="form-grid">
          {step.fields?.map((f) => (
            <label key={f.name}>
              {f.label}
              <input
                type={f.type === 'number' ? 'number' : 'text'}
                value={fields[f.name] || ''}
                onChange={(e) => upd(f.name, e.target.value)}
              />
            </label>
          ))}
        </div>
      )}

      {/* --- Сборка формулы из токенов --- */}
      {step.input_type === 'token_order' && (
        <div>
          <div className="token-bank">
            {step.tokens?.map((t, i) => (
              <button
                key={`${t}-${i}`}
                type="button"
                className="token"
                onClick={() => setTokens((prev) => [...prev, t])}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="formula-panel">
            {tokens.length ? (
              tokens.map((t, i) => (
                <span
                  key={`${t}-${i}`}
                  className="formula-token"
                  title="Нажмите, чтобы удалить"
                  onClick={() => removeToken(i)}
                >
                  {t} ×
                </span>
              ))
            ) : (
              <span className="muted">Нажимайте на символы, чтобы собрать формулу</span>
            )}
          </div>
          <button className="ghost" type="button" onClick={() => setTokens([])}>
            Очистить всё
          </button>
        </div>
      )}

      {/* --- Последовательность --- */}
      {step.input_type === 'sequence' && (
        <label>
          Последовательность через запятую
          <input
            value={fields.items || ''}
            onChange={(e) => upd('items', e.target.value)}
            placeholder="a, b, c"
          />
        </label>
      )}

      {/* --- Разбиение на группы --- */}
      {step.input_type === 'split' && (
        <div className="form-grid two">
          <label>
            Левая группа
            <input
              value={fields.left || ''}
              onChange={(e) => upd('left', e.target.value)}
              placeholder="a, b"
            />
          </label>
          <label>
            Правая группа
            <input
              value={fields.right || ''}
              onChange={(e) => upd('right', e.target.value)}
              placeholder="c, d"
            />
          </label>
        </div>
      )}

      {/* --- Кодовая таблица --- */}
      {step.input_type === 'code_map' && (
        <label>
          Кодовая таблица
          <textarea
            rows={7}
            value={fields.code_map || ''}
            onChange={(e) => upd('code_map', e.target.value)}
            placeholder={'a=00\nb=01\nc=10'}
          />
        </label>
      )}

      {/* --- Эссе с счётчиком слов --- */}
      {step.input_type === 'essay' && (
        <div className="essay-grid">
          {draftHint && <p className="muted small">Восстановлен черновик из браузера</p>}
          <p className="muted small">Черновик сохраняется автоматически</p>
          <EssayWordCount sections={fields as Record<string, string>} />
          <label>
            Введение
            <textarea rows={4} value={fields.intro || ''} onChange={(e) => upd('intro', e.target.value)} />
          </label>
          <label>
            Тезисы
            <textarea rows={4} value={fields.theses || ''} onChange={(e) => upd('theses', e.target.value)} />
          </label>
          <label>
            Аргументы
            <textarea rows={5} value={fields.arguments || ''} onChange={(e) => upd('arguments', e.target.value)} />
          </label>
          <label>
            Вывод
            <textarea rows={4} value={fields.conclusion || ''} onChange={(e) => upd('conclusion', e.target.value)} />
          </label>
        </div>
      )}

      <div className="step-actions">
        {stepSubmissions?.exhausted && (
          <p className="alert error">
            Лимит попыток на этом шаге исчерпан. Вернитесь к контрольной или обратитесь к преподавателю.
          </p>
        )}
        <button
          className="primary"
          onClick={submit}
          disabled={disabled || busy || stepSubmissions?.exhausted}
        >
          {busy ? 'Проверяем...' : 'Проверить шаг'}
        </button>
      </div>
    </section>
  );
}

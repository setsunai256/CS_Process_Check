import { useEffect, useMemo, useState } from 'react';
import { loadEssayDraft, useEssayDraftAutosave } from '../hooks/useEssayDraft';
import type { CurrentStep, StepSubmissions, StepToken, TaskState } from '../types';
import { useLanguage } from '../context/LanguageContext';

type Props = {
  step: CurrentStep;
  taskId?: string;
  stepSubmissions?: StepSubmissions;
  history?: TaskState['history'];
  onSubmit: (payload: Record<string, unknown>, secondsSpent: number) => Promise<void>;
  onTelemetry: (eventType: string, payload?: Record<string, unknown>) => void;
  disabled?: boolean;
};

type RenderedDivisionRow = { dividend: number; base: number };

function wordCount(text: string): number {
  return text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
}

function EssayWordCount({ sections, t }: { sections: Record<string, string>; t: (key: string) => string }) {
  const total = Object.values(sections).reduce((acc, s) => acc + wordCount(s), 0);
  const MIN = 90;
  const color = total >= MIN ? 'var(--success)' : 'var(--c-main)';
  return (
    <p className="word-count" style={{ color }}>
      {t('step.words')} {total} / {MIN} {t('step.minimum')}
    </p>
  );
}

function tokenValue(token: StepToken): string {
  return typeof token === 'string' ? token : token.id;
}

function tokenLabel(token: StepToken): string {
  return typeof token === 'string' ? token : token.label;
}

function tokenMeta(token: StepToken): string | undefined {
  return typeof token === 'string' ? undefined : token.meta;
}

function asNumber(value: string | undefined): number | undefined {
  if (value == null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toggleBitStringValue(value: string | undefined, fallback: string): string {
  const current = value ?? fallback;
  return current === '1' ? '0' : '1';
}

export default function StepRenderer({
  step,
  taskId,
  stepSubmissions,
  history = [],
  onSubmit,
  onTelemetry,
  disabled,
}: Props) {
  const { t } = useLanguage();
  const [fields, setFields] = useState<Record<string, string>>({});
  const [tokens, setTokens] = useState<string[]>([]);
  const [usedTokenIndexes, setUsedTokenIndexes] = useState<number[]>([]);
  const [coverage, setCoverage] = useState<Record<string, number[]>>({});
  const [bits, setBits] = useState<Record<string, number>>({});
  const [startedAt, setStartedAt] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [draftHint, setDraftHint] = useState(false);

  const isEssay = step.input_type === 'essay' || step.input_type === 'theory_answer';
  useEssayDraftAutosave(taskId, step.index, isEssay && Boolean(taskId), fields);

  useEffect(() => {
    setTokens([]);
    setUsedTokenIndexes([]);
    setCoverage({});
    setBits({});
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

  function addToken(token: StepToken, sourceIndex: number) {
    if (usedTokenIndexes.includes(sourceIndex)) return;
    setTokens((prev) => [...prev, tokenValue(token)]);
    setUsedTokenIndexes((prev) => [...prev, sourceIndex]);
  }

  function removeToken(idx: number) {
    setTokens((prev) => prev.filter((_, i) => i !== idx));
    setUsedTokenIndexes((prev) => prev.filter((_, i) => i !== idx));
  }

  function toggleCoverage(parity: number, position: number) {
    const key = String(parity);
    setCoverage((prev) => {
      const current = new Set(prev[key] || []);
      if (current.has(position)) current.delete(position);
      else current.add(position);
      return { ...prev, [key]: Array.from(current).sort((a, b) => a - b) };
    });
  }

  function setBit(position: number, bit: number) {
    setBits((prev) => ({ ...prev, [String(position)]: bit }));
  }

  function appendCode(symbol: string, value: string) {
    const key = `code_${symbol}`;
    upd(key, `${fields[key] || ''}${value}`);
  }

  function backspaceCode(symbol: string) {
    const key = `code_${symbol}`;
    upd(key, (fields[key] || '').slice(0, -1));
  }

  const visibleDivisionRows = useMemo<RenderedDivisionRow[]>(() => {
    if (step.input_type !== 'division_table') return [];
    if (typeof step.start_dividend === 'number' && typeof step.row_count === 'number') {
      const rows: RenderedDivisionRow[] = [];
      let dividend = step.start_dividend;
      const base = step.base || 2;
      for (let idx = 0; idx < step.row_count; idx += 1) {
        rows.push({ dividend, base });
        const q = asNumber(fields[`q_${idx}`]);
        if (q === undefined || idx === step.row_count - 1 || q <= 0) break;
        dividend = q;
      }
      return rows;
    }
    return step.rows || [];
  }, [fields, step]);

  const codeSymbols = step.symbols || step.tokens || [];

  const payload = useMemo(() => {
    switch (step.input_type) {
      case 'choice':
        return { value: fields.value };
      case 'token_order':
      case 'symbol_order':
        return { tokens };
      case 'split_index':
        return { split_after_index: asNumber(fields.split_after_index) };
      case 'division_table':
        return {
          rows: visibleDivisionRows.map((row, idx) => ({
            dividend: row.dividend,
            quotient: asNumber(fields[`q_${idx}`]),
            remainder: asNumber(fields[`r_${idx}`]),
          })),
        };
      case 'power_sum_table':
        return {
          rows: (step.terms || []).map((row, idx) => ({
            bit: row.bit,
            weight: row.weight,
            contribution: asNumber(fields[`c_${idx}`]),
          })),
          answer: asNumber(fields.answer),
        };
      case 'coverage_table':
        return { coverage };
      case 'bit_table':
        return { bits };
      case 'codeword_table': {
        const codeword = (step.positions || [])
          .map((p) => {
            if (typeof p === 'number') return fields[`cw_${p}`] || '';
            return p.editable ? fields[`cw_${p.position}`] || '' : p.value;
          })
          .join('');
        return { codeword };
      }
      case 'hamming_syndrome': {
        const syndrome: Record<string, number | undefined> = {};
        (step.parity_positions || []).forEach((p) => {
          syndrome[String(p)] = asNumber(fields[`s_${p}`]);
        });
        const correctedCodeword = (step.positions || [])
          .map((p, idx) => {
            const position = typeof p === 'number' ? p : p.position;
            const fallback = step.received_bits?.[idx] || '0';
            return fields[`corr_${position}`] ?? fallback;
          })
          .join('');
        return {
          syndrome,
          error_position: asNumber(fields.error_position),
          corrected_codeword: correctedCodeword,
        };
      }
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
      case 'code_table_builder': {
        const codeMap: Record<string, string> = {};
        codeSymbols.forEach((symbol) => {
          const id = tokenValue(symbol);
          codeMap[id] = fields[`code_${id}`] || '';
        });
        return { code_map: codeMap };
      }
      case 'theory_answer':
        return { answer: fields.answer || '' };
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
  }, [fields, tokens, step, coverage, bits, visibleDivisionRows, codeSymbols]);

  async function submit() {
    setBusy(true);
    try {
      await onSubmit(payload, (Date.now() - startedAt) / 1000);
    } finally {
      setBusy(false);
    }
  }

  const splitIndex = asNumber(fields.split_after_index);
  const splitTokens = step.tokens || [];
  const coveragePositions = (step.positions || []).filter((p): p is number => typeof p === 'number');
  const leftSplit = splitIndex === undefined ? [] : splitTokens.slice(0, splitIndex + 1);
  const rightSplit = splitIndex === undefined ? [] : splitTokens.slice(splitIndex + 1);
  const splitHistory = history.filter((item) => item.is_correct && item.step_type === 'split_index');

  return (
    <section
      className="task-step"
      onPaste={() => onTelemetry('paste', { step_index: step.index })}
    >
      <div className="step-badge">{t('result.step')} {step.index + 1}</div>
      {stepSubmissions && (
        <p className={`attempts-pill ${stepSubmissions.exhausted ? 'exhausted' : ''}`}>
          {t('step.attempts')} {stepSubmissions.used} / {stepSubmissions.max}
          {!stepSubmissions.exhausted && ` · ${t('step.remaining')} ${stepSubmissions.remaining}`}
        </p>
      )}
      <h2>{step.title}</h2>
      <p className="muted">{step.description}</p>

      {step.formula && (
        <div className="formula-card">
          <strong>{t('step.formula')}</strong>
          <code>{step.formula}</code>
          {step.formula_note && <p>{step.formula_note}</p>}
          {step.formula_values && step.formula_values.length > 0 && (
            <div className="formula-values">
              {step.formula_values.map((value) => <span key={value}>{value}</span>)}
            </div>
          )}
        </div>
      )}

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

      {(step.input_type === 'token_order' || step.input_type === 'symbol_order') && (
        <div className="interactive-card">
          <div className="token-bank">
            {step.tokens?.map((tok, i) => (
              <button
                key={`${tokenValue(tok)}-${i}`}
                type="button"
                className="token"
                disabled={usedTokenIndexes.includes(i)}
                onClick={() => addToken(tok, i)}
              >
                <span>{tokenLabel(tok)}</span>
                {tokenMeta(tok) && <small>{tokenMeta(tok)}</small>}
              </button>
            ))}
          </div>
          <div className="formula-panel token-target">
            {tokens.length ? (
              tokens.map((tokValue, i) => (
                <span
                  key={`${tokValue}-${i}`}
                  className="formula-token"
                  title={t('step.click_to_remove')}
                  onClick={() => removeToken(i)}
                >
                  {tokValue}
                </span>
              ))
            ) : (
              <span className="muted">{t('step.token_hint')}</span>
            )}
          </div>
          <button
            className="ghost"
            type="button"
            onClick={() => {
              setTokens([]);
              setUsedTokenIndexes([]);
            }}
          >
            {t('step.clear_all')}
          </button>
        </div>
      )}

      {step.input_type === 'split_index' && (
        <div className="interactive-card">
          <div className="split-row">
            {splitTokens.map((splitToken, idx) => (
              <div key={`${tokenValue(splitToken)}-${idx}`} className="split-token-wrap">
                <div className="token readonly">
                  <span>{tokenLabel(splitToken)}</span>
                  {tokenMeta(splitToken) && <small>{tokenMeta(splitToken)}</small>}
                </div>
                {idx < splitTokens.length - 1 && (
                  <button
                    type="button"
                    className={`split-divider ${splitIndex === idx ? 'active' : ''}`}
                    onClick={() => upd('split_after_index', String(idx))}
                    title={t('step.split_here')}
                  >
                    ||
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="split-preview">
            <div>
              <strong>{t('step.group0')}</strong>
              <p>{leftSplit.length ? leftSplit.map(tokenLabel).join(', ') : t('step.not_selected')}</p>
            </div>
            <div>
              <strong>{t('step.group1')}</strong>
              <p>{rightSplit.length ? rightSplit.map(tokenLabel).join(', ') : t('step.not_selected')}</p>
            </div>
          </div>
        </div>
      )}

      {step.input_type === 'division_table' && (
        <div className="interactive-card table-scroll">
          <p className="muted small">
            {t('step.next_row_hint')}
          </p>
          <table className="interactive-table">
            <thead>
              <tr>
                <th>{t('step.dividend')}</th>
                <th>{t('step.base')}</th>
                <th>{t('step.quotient')}</th>
                <th>{t('step.remainder')}</th>
              </tr>
            </thead>
            <tbody>
              {visibleDivisionRows.map((row, idx) => (
                <tr key={`${row.dividend}-${idx}`}>
                  <td>{row.dividend}</td>
                  <td>{row.base}</td>
                  <td>
                    <input
                      type="number"
                      value={fields[`q_${idx}`] || ''}
                      onChange={(e) => upd(`q_${idx}`, e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      value={fields[`r_${idx}`] || ''}
                      onChange={(e) => upd(`r_${idx}`, e.target.value)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {step.input_type === 'power_sum_table' && (
        <div className="interactive-card table-scroll">
          <table className="interactive-table power-table">
            <thead>
              <tr>
                <th>{t('step.bit')}</th>
                <th>{t('step.weight')}</th>
                <th>{t('step.contribution')}</th>
              </tr>
            </thead>
            <tbody>
              {step.terms?.map((term, idx) => (
                <tr key={`${term.weight}-${idx}`}>
                  <td>{term.bit}</td>
                  <td>{term.weight}</td>
                  <td>
                    <input
                      type="number"
                      step="any"
                      value={fields[`c_${idx}`] || ''}
                      onChange={(e) => upd(`c_${idx}`, e.target.value)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <label className="inline-total">
            {t('step.final_sum')}
            <input
              type="number"
              step="any"
              value={fields.answer || ''}
              onChange={(e) => upd('answer', e.target.value)}
            />
          </label>
        </div>
      )}

      {step.input_type === 'coverage_table' && (
        <div className="interactive-card table-scroll">
          <table className="interactive-table coverage-table">
            <thead>
              <tr>
                <th>{t('step.parity_bit')}</th>
                {coveragePositions.map((p) => <th key={p}>{p}</th>)}
              </tr>
            </thead>
            <tbody>
              {step.parity_positions?.map((parity) => (
                <tr key={parity}>
                  <th>P{parity}</th>
                  {coveragePositions.map((position) => {
                    const checked = (coverage[String(parity)] || []).includes(position);
                    return (
                      <td key={position}>
                        <button
                          type="button"
                          className={`bit-toggle ${checked ? 'active' : ''}`}
                          onClick={() => toggleCoverage(parity, position)}
                        >
                          {checked ? '✓' : ''}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {step.input_type === 'bit_table' && (
        <div className="interactive-card table-scroll">
          <table className="interactive-table bit-table">
            <thead>
              <tr>
                {step.positions?.map((p) => (
                  <th key={typeof p === 'number' ? p : p.position}>{typeof p === 'number' ? p : p.position}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {step.positions?.map((p) => {
                  const pos = typeof p === 'number' ? p : p.position;
                  const label = typeof p === 'number' ? String(p) : p.label;
                  return <td key={pos}>{label}</td>;
                })}
              </tr>
              <tr>
                {step.positions?.map((p) => {
                  if (typeof p === 'number') return <td key={p}>—</td>;
                  if (!p.editable) return <td key={p.position} className="fixed-bit">{p.value}</td>;
                  const current = bits[String(p.position)];
                  return (
                    <td key={p.position}>
                      <div className="bit-choice">
                        <button
                          type="button"
                          className={current === 0 ? 'active' : ''}
                          onClick={() => setBit(p.position, 0)}
                        >
                          0
                        </button>
                        <button
                          type="button"
                          className={current === 1 ? 'active' : ''}
                          onClick={() => setBit(p.position, 1)}
                        >
                          1
                        </button>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {step.input_type === 'code_table_builder' && (
        <div className="interactive-card code-builder">
          <div className="split-history-panel">
            <strong>{t('step.split_tree')}</strong>
            {splitHistory.length === 0 && <p className="muted small">{t('step.split_tree_empty')}</p>}
            {splitHistory.map((item) => {
              const symbols = (item.accumulated_data?.symbols as string[] | undefined) || [];
              const splitAfter = Number(item.user_payload?.split_after_index);
              const left = symbols.slice(0, splitAfter + 1);
              const right = symbols.slice(splitAfter + 1);
              return (
                <div className="split-history-item" key={item.id}>
                  <span>{item.prompt}</span>
                  <code>{left.join(', ')} → 0</code>
                  <code>{right.join(', ')} → 1</code>
                </div>
              );
            })}
          </div>
          <table className="interactive-table code-table">
            <thead>
              <tr>
                <th>{t('step.symbol')}</th>
                <th>{t('step.probability')}</th>
                <th>{t('step.code')}</th>
                <th>{t('step.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {codeSymbols.map((symbol) => {
                const id = tokenValue(symbol);
                const code = fields[`code_${id}`] || '';
                return (
                  <tr key={id}>
                    <td>{tokenLabel(symbol)}</td>
                    <td>{tokenMeta(symbol) || '—'}</td>
                    <td><span className="code-chip">{code || '∅'}</span></td>
                    <td>
                      <div className="bit-choice wide">
                        <button type="button" onClick={() => appendCode(id, '0')}>+0</button>
                        <button type="button" onClick={() => appendCode(id, '1')}>+1</button>
                        <button type="button" onClick={() => backspaceCode(id)}>⌫</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {step.input_type === 'codeword_table' && (
        <div className="interactive-card table-scroll">
          <table className="interactive-table bit-table">
            <thead>
              <tr>
                {step.positions?.map((p) => (
                  <th key={typeof p === 'number' ? p : p.position}>{typeof p === 'number' ? p : p.position}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {step.positions?.map((p) => {
                  if (typeof p === 'number') return <td key={p}>—</td>;
                  return <td key={p.position}>{p.label}</td>;
                })}
              </tr>
              <tr>
                {step.positions?.map((p) => {
                  if (typeof p === 'number') return <td key={p}>—</td>;
                  if (!p.editable) return <td key={p.position} className="fixed-bit">{p.value}</td>;
                  const current = fields[`cw_${p.position}`];
                  return (
                    <td key={p.position}>
                      <div className="bit-choice">
                        <button type="button" className={current === '0' ? 'active' : ''} onClick={() => upd(`cw_${p.position}`, '0')}>0</button>
                        <button type="button" className={current === '1' ? 'active' : ''} onClick={() => upd(`cw_${p.position}`, '1')}>1</button>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {step.input_type === 'hamming_syndrome' && (
        <div className="interactive-card hamming-diagnostics table-scroll">
          <table className="interactive-table bit-table">
            <thead>
              <tr>
                {step.positions?.map((p) => <th key={typeof p === 'number' ? p : p.position}>{typeof p === 'number' ? p : p.position}</th>)}
              </tr>
            </thead>
            <tbody>
              <tr>
                {step.received_bits?.map((bit, idx) => <td key={idx} className="fixed-bit">{bit}</td>)}
              </tr>
              <tr>
                {step.positions?.map((p, idx) => {
                  const position = typeof p === 'number' ? p : p.position;
                  const fallback = step.received_bits?.[idx] || '0';
                  const current = fields[`corr_${position}`] ?? fallback;
                  return (
                    <td key={position}>
                      <button
                        type="button"
                        className={`bit-toggle active ${current !== fallback ? 'changed' : ''}`}
                        onClick={() => upd(`corr_${position}`, toggleBitStringValue(fields[`corr_${position}`], fallback))}
                        title={t('step.click_to_invert')}
                      >
                        {current}
                      </button>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>

          <div className="syndrome-grid">
            <div>
              <strong>{t('step.syndrome')}</strong>
              <div className="bit-choice wide">
                {step.parity_positions?.map((p) => (
                  <span key={p} className="syndrome-cell">
                    S{p}
                    <button type="button" className={fields[`s_${p}`] === '0' ? 'active' : ''} onClick={() => upd(`s_${p}`, '0')}>0</button>
                    <button type="button" className={fields[`s_${p}`] === '1' ? 'active' : ''} onClick={() => upd(`s_${p}`, '1')}>1</button>
                  </span>
                ))}
              </div>
            </div>
            <div>
              <strong>{t('step.error_position')}</strong>
              <div className="position-bank">
                {step.positions?.map((p) => {
                  const position = typeof p === 'number' ? p : p.position;
                  return (
                    <button
                      type="button"
                      key={position}
                      className={fields.error_position === String(position) ? 'active' : ''}
                      onClick={() => upd('error_position', String(position))}
                    >
                      {position}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {step.input_type === 'sequence' && (
        <label>
          {t('step.sequence_comma')}
          <input
            value={fields.items || ''}
            onChange={(e) => upd('items', e.target.value)}
            placeholder="a, b, c"
          />
        </label>
      )}

      {step.input_type === 'split' && (
        <div className="form-grid two">
          <label>
            {t('step.left_group')}
            <input
              value={fields.left || ''}
              onChange={(e) => upd('left', e.target.value)}
              placeholder="a, b"
            />
          </label>
          <label>
            {t('step.right_group')}
            <input
              value={fields.right || ''}
              onChange={(e) => upd('right', e.target.value)}
              placeholder="c, d"
            />
          </label>
        </div>
      )}

      {step.input_type === 'code_map' && (
        <label>
          {t('step.code_table')}
          <textarea
            rows={7}
            value={fields.code_map || ''}
            onChange={(e) => upd('code_map', e.target.value)}
            placeholder={'a=00\nb=01\nc=10'}
          />
        </label>
      )}

      {step.input_type === 'theory_answer' && (
        <div className="essay-grid">
          {draftHint && <p className="muted small">{t('step.draft_restored')}</p>}
          <p className="muted small">{t('step.draft_saved')}</p>
          <EssayWordCount sections={{ answer: fields.answer || '' }} t={t} />
          <p className="muted small">{t('step.llm_theory_note')}</p>
          <label>
            {t('step.theory_answer')}
            <textarea
              rows={12}
              value={fields.answer || ''}
              onChange={(e) => upd('answer', e.target.value)}
              placeholder={step.placeholder || t('step.theory_answer_placeholder')}
            />
          </label>
        </div>
      )}

      {step.input_type === 'essay' && (
        <div className="essay-grid">
          {draftHint && <p className="muted small">{t('step.draft_restored')}</p>}
          <p className="muted small">{t('step.draft_saved')}</p>
          <EssayWordCount sections={fields as Record<string, string>} t={t} />
          <label>
            {t('step.intro')}
            <textarea rows={4} value={fields.intro || ''} onChange={(e) => upd('intro', e.target.value)} />
          </label>
          <label>
            {t('step.theses')}
            <textarea rows={4} value={fields.theses || ''} onChange={(e) => upd('theses', e.target.value)} />
          </label>
          <label>
            {t('step.arguments')}
            <textarea rows={5} value={fields.arguments || ''} onChange={(e) => upd('arguments', e.target.value)} />
          </label>
          <label>
            {t('step.conclusion')}
            <textarea rows={4} value={fields.conclusion || ''} onChange={(e) => upd('conclusion', e.target.value)} />
          </label>
        </div>
      )}

      <div className="step-actions">
        {stepSubmissions?.exhausted && (
          <p className="alert error">
            {t('step.exhausted')}
          </p>
        )}
        <button
          className="primary"
          onClick={submit}
          disabled={disabled || busy || stepSubmissions?.exhausted}
        >
          {busy ? t('step.checking') : t('step.check_step')}
        </button>
      </div>
    </section>
  );
}

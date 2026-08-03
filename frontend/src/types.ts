export type User = {
  id: number;
  email: string;
  full_name: string;
  group_name: string;
  role: 'student' | 'teacher';
};

export type Assignment = {
  id: number;
  variant_number: number;
  deadline_at: string;
  status: string;
  accuracy_score: number;
  independence_score: number;
  final_score: number;
  effective_score?: number;
  grade?: number;
  teacher_adjusted_score?: number | null;
  teacher_comment?: string | null;
  parameters: {
    x: number;
    k: number;
    probabilities: Record<string, number>;
    binary_source?: string | null;
  };
};

export type TaskCard = {
  task_id: string;
  title: string;
  category: string;
  status: string;
  current_step: number;
  points_total: number;
  points_awarded: number;
  progress_percent: number;
};

export type StepSubmissions = {
  used: number;
  max: number;
  remaining: number;
  exhausted: boolean;
};

export type StepToken = string | { id: string; label: string; meta?: string };

export type DivisionRow = { dividend: number; base: number };

export type PowerTerm = { bit: string; weight: number };

export type BitPosition = {
  position: number;
  label: string;
  value: string;
  editable: boolean;
};

export type CurrentStep = {
  index: number;
  kind: string;
  input_type:
    | 'choice'
    | 'fields'
    | 'token_order'
    | 'symbol_order'
    | 'split_index'
    | 'division_table'
    | 'power_sum_table'
    | 'coverage_table'
    | 'bit_table'
    | 'sequence'
    | 'split'
    | 'code_map'
    | 'code_table_builder'
    | 'codeword_table'
    | 'hamming_syndrome'
    | 'essay'
    | 'theory_answer';
  title: string;
  description: string;
  choices?: { value: string; label: string }[];
  fields?: { name: string; label: string; type: 'text' | 'number'; tolerance?: number }[];
  tokens?: StepToken[];
  rows?: DivisionRow[];
  base?: number;
  start_dividend?: number;
  row_count?: number;
  source?: string;
  terms?: PowerTerm[];
  symbols?: StepToken[];
  code_alphabet?: string[];
  max_code_length?: number;
  positions?: number[] | BitPosition[];
  parity_positions?: number[];
  received_bits?: string[];
  formula?: string;
  formula_note?: string;
  formula_values?: string[];
  min_words?: number;
  placeholder?: string;
};

export type TaskState = {
  task: {
    task_id: string;
    title: string;
    category: string;
    description: string;
    status: string;
    current_step: number;
    points_total: number;
    points_awarded: number;
    correct_answer?: string | null;
  };
  variant: Assignment['parameters'] & { variant_number: number };
  current_step: CurrentStep | null;
  step_submissions: StepSubmissions;
  history: Array<{
    id: number;
    step_index: number;
    step_type: string;
    prompt: string;
    user_payload: Record<string, unknown>;
    is_correct: boolean;
    requires_manual_review?: boolean;
    feedback: string;
    seconds_spent: number;
    created_at: string;
    accumulated_data?: Record<string, unknown>;
  }>;
};

export type GroupSummary = {
  group_name: string;
  students: number;
  attempts: number;
  submitted: number;
  in_progress: number;
  avg_score: number | null;
  avg_accuracy: number | null;
  avg_independence: number | null;
  paste_events: number;
};

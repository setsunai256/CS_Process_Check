export type User = {
  id: number;
  email: string;
  full_name: string;
  group_name: string;
  role: 'student' | 'teacher';
  birthday_day: number;
  birthday_month: number;
  student_ticket: string;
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
    d: number;
    m: number;
    x: number;
    k: number;
    probabilities: Record<string, number>;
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

export type CurrentStep = {
  index: number;
  kind: string;
  input_type: 'choice' | 'fields' | 'token_order' | 'sequence' | 'split' | 'code_map' | 'essay';
  title: string;
  description: string;
  choices?: { value: string; label: string }[];
  fields?: { name: string; label: string; type: 'text' | 'number'; tolerance?: number }[];
  tokens?: string[];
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
    feedback: string;
    seconds_spent: number;
    created_at: string;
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

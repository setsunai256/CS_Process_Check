export const API_URL = import.meta.env.VITE_API_URL ?? '';
export const apiUrl = (path: string) => `${API_URL}${path}`;

function getUiLanguage(): 'ru' | 'en' {
  const lang = localStorage.getItem('processcheck_language');
  return lang === 'en' ? 'en' : 'ru';
}

export function getToken(): string | null {
  return localStorage.getItem('processcheck_token');
}

export function setToken(t: string | null): void {
  if (t) {
    localStorage.setItem('processcheck_token', t);
  } else {
    localStorage.removeItem('processcheck_token');
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  headers.set('Accept-Language', getUiLanguage());
  headers.set('X-UI-Language', getUiLanguage());

  const res = await fetch(apiUrl(path), { ...options, headers });

  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      msg = body.detail || msg;
    } catch {}
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const postJson = <T,>(path: string, data: unknown) =>
  api<T>(path, { method: 'POST', body: JSON.stringify(data) });

export const patchJson = <T,>(path: string, data: unknown) =>
  api<T>(path, { method: 'PATCH', body: JSON.stringify(data) });

// API функции для визуальных компонентов с улучшенной обработкой ошибок
export const getStudentActivity = async (studentId: string | number) => {
  try {
    return await api<{ activity_data: Array<{ hour: number; day: number; activity: number }> }>(`/api/analytics/student/${studentId}/activity`);
  } catch (error) {
    console.warn('Failed to fetch student activity, using empty data');
    // Return empty data structure to prevent errors
    return { activity_data: [] };
  }
};

export const getDetailedStats = async (attemptId: number) => {
  try {
    return await api<{ detailed_metrics: Record<string, number>; patterns: string[] }>(`/api/analytics/attempts/${attemptId}/detailed`);
  } catch (error) {
    console.warn('Failed to fetch detailed stats, using empty data');
    return { detailed_metrics: {}, patterns: [] };
  }
};

export const getRealtimeProgress = async (attemptId: number) => {
  try {
    return await api<{ progress: number; time_remaining: string; current_step: number }>(`/api/analytics/attempts/${attemptId}/realtime`);
  } catch (error) {
    console.warn('Failed to fetch realtime progress, using empty data');
    return { progress: 0, time_remaining: '0:00:00', current_step: 0 };
  }
};

export const getGroupComparison = async (groupId: string) => {
  try {
    return await api<{ average_progress: number; student_rank: number; total_students: number }>(`/api/analytics/group/${groupId}/comparison`);
  } catch (error) {
    console.warn('Failed to fetch group comparison, using empty data');
    return { average_progress: 0, student_rank: 0, total_students: 0 };
  }
};

// API функции для системы достижений
export const getAchievements = async (studentId: string | number) => {
  try {
    return await api<{ achievements: Array<{ id: string; title: string; icon: string; description: string; earned_at?: string }> }>(`/api/achievements/${studentId}`);
  } catch (error) {
    console.warn('Failed to fetch achievements, using empty data');
    return { achievements: [] };
  }
};

export const unlockAchievement = async (achievementId: string) => {
  try {
    return await api<{ success: boolean; achievement: any }>(`/api/achievements/${achievementId}/unlock`, { method: 'POST' });
  } catch (error) {
    console.warn('Failed to unlock achievement');
    return { success: false, achievement: null };
  }
};

// API функции для сравнения результатов
export const getClassRankings = async (groupId: string) => {
  try {
    return await api<{ rankings: Array<{ student_name: string; score: number; rank: number }> }>(`/api/analytics/group/${groupId}/rankings`);
  } catch (error) {
    console.warn('Failed to fetch class rankings, using empty data');
    return { rankings: [] };
  }
};

// API функции для напоминаний о дедлайнах
export const getDeadlineReminders = async (studentId: string | number) => {
  try {
    return await api<{ reminders: Array<{ id: string; deadline: string; task_title: string; hours_remaining: number }> }>(`/api/reminders/${studentId}`);
  } catch (error) {
    console.warn('Failed to fetch deadline reminders, using empty data');
    return { reminders: [] };
  }
};

export const setReminder = async (taskId: string, remindBefore: number) => {
  try {
    return await api<{ success: boolean }>(`/api/reminders/${taskId}`, { method: 'POST', body: JSON.stringify({ remind_before: remindBefore }) });
  } catch (error) {
    console.warn('Failed to set reminder');
    return { success: false };
  }
};

// API функции для обучающих материалов
export const getLearningMaterials = async (category?: string) => {
  try {
    const url = category ? `/api/materials?category=${encodeURIComponent(category)}` : '/api/materials';
    return await api<{ materials: Array<{ id: string; title: string; type: string; content: string; category: string }> }>(url);
  } catch (error) {
    console.warn('Failed to fetch learning materials, using empty data');
    return { materials: [] };
  }
};

// API функции для статистики пользователя
export const getUserStats = async (studentId: string | number) => {
  try {
    return await api<{ 
      total_assignments: number; 
      completed_assignments: number; 
      average_score: number; 
      total_time_spent: number; 
      streak_days: number;
      best_category: string;
    }>(`/api/analytics/student/${studentId}/stats`);
  } catch (error) {
    console.warn('Failed to fetch user stats, using empty data');
    return { 
      total_assignments: 0, 
      completed_assignments: 0, 
      average_score: 0, 
      total_time_spent: 0, 
      streak_days: 0,
      best_category: ''
    };
  }
};

// OAuth функции для входа через ТУСУР
export const isTusurOAuthConfigured = (): boolean => {
  return !!(import.meta.env.VITE_TUSUR_CLIENT_ID && import.meta.env.VITE_TUSUR_CLIENT_ID !== '');
};

export const loginWithTusur = () => {
  if (!isTusurOAuthConfigured()) {
    console.warn('TUSUR OAuth not configured. Please set VITE_TUSUR_CLIENT_ID environment variable.');
    // В реальном приложении можно показать уведомление пользователю
    alert(getUiLanguage() === 'en' ? 'TUSUR login is temporarily unavailable. Please use regular login.' : 'Вход через ТУСУР временно недоступен. Пожалуйста, используйте обычный вход.');
    return;
  }

  const params = new URLSearchParams({
    client_id: import.meta.env.VITE_TUSUR_CLIENT_ID || 'cs-processcheck',
    redirect_uri: `${window.location.origin}/auth/tusur/callback`,
    response_type: 'code',
    scope: 'read profile',
  });
  
  window.location.href = `https://tusur.ru/oauth/authorize?${params.toString()}`;
};

export const handleTusurCallback = async (code: string) => {
  try {
    const result = await api<{ token: string; user: any }>('/api/auth/tusur/callback', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
    
    if (result.token) {
      setToken(result.token);
    }
    
    return result;
  } catch (error) {
    console.error('TUSUR OAuth callback failed:', error);
    // Graceful fallback - не прерываем работу приложения
    throw error;
  }
};

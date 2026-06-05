import { createContext, useContext, useState } from 'react';

type Language = 'ru' | 'en';

type Translations = {
  [key: string]: {
    ru: string;
    en: string;
  };
};

const translations: Translations = {
  // Navigation
  'nav.home': { ru: 'Главная', en: 'Home' },
  'nav.assignment': { ru: 'Контрольная', en: 'Assignment' },
  'nav.my_result': { ru: 'Мой результат', en: 'My Result' },
  'nav.about': { ru: 'О системе', en: 'About' },
  'nav.admin': { ru: 'Панель преподавателя', en: 'Admin Panel' },
  'nav.light_theme': { ru: 'Светлая тема', en: 'Light Theme' },
  'nav.dark_theme': { ru: 'Темная тема', en: 'Dark Theme' },
  'nav.switch_light': { ru: 'Переключить на светлую тему', en: 'Switch to Light Theme' },
  'nav.switch_dark': { ru: 'Переключить на темную тему', en: 'Switch to Dark Theme' },
  'nav.logout': { ru: 'Выйти', en: 'Logout' },
  
  // Auth
  'auth.login': { ru: 'Вход', en: 'Login' },
  'auth.register': { ru: 'Регистрация', en: 'Register' },
  'auth.email': { ru: 'Email', en: 'Email' },
  'auth.password': { ru: 'Пароль', en: 'Password' },
  'auth.enter': { ru: 'Войти', en: 'Enter' },
  'auth.register_student': { ru: 'Зарегистрироваться студентом', en: 'Register as Student' },
  'auth.entering': { ru: 'Входим...', en: 'Entering...' },
  
  // Dashboard
  'dashboard.welcome': { ru: 'Добро пожаловать', en: 'Welcome' },
  'dashboard.assignment_info': { ru: 'Студенты проходят контрольную, преподаватель смотрит журнал и оценки.', en: 'Students take the exam, teacher reviews grades and journal.' },
  'dashboard.results': { ru: 'Результаты студентов', en: 'Student Results' },
  'dashboard.description': { ru: 'Сводка, журналы и корректировка оценок.', en: 'Summary, journals and grade adjustments.' },
  'dashboard.export_csv': { ru: 'Экспорт CSV', en: 'Export CSV' },
  'dashboard.pdf_group': { ru: 'PDF всех сданных (группа)', en: 'PDF of All Submitted (Group)' },
  'dashboard.group_summary': { ru: 'Сводка по группам', en: 'Group Summary' },
  'dashboard.students': { ru: 'Студентов', en: 'Students' },
  'dashboard.progress': { ru: 'Прогресс', en: 'Progress' },
  'dashboard.submitted': { ru: 'Сдано', en: 'Submitted' },
  'dashboard.in_progress': { ru: 'В процессе', en: 'In Progress' },
  'dashboard.avg_score': { ru: 'Средний итог', en: 'Average Score' },
  'dashboard.paste_events': { ru: 'Вставки', en: 'Paste Events' },
  
  // Buttons
  'button.submit': { ru: 'Отправить', en: 'Submit' },
  'button.cancel': { ru: 'Отмена', en: 'Cancel' },
  'button.save': { ru: 'Сохранить', en: 'Save' },
  'button.back': { ru: 'Назад', en: 'Back' },
  'button.next': { ru: 'Далее', en: 'Next' },
  'button.to_assignment': { ru: 'К контрольной', en: 'To Assignment' },
  
  // Status
  'status.pending': { ru: 'Ожидает', en: 'Pending' },
  'status.completed': { ru: 'Выполнено', en: 'Completed' },
  'status.in_progress': { ru: 'В процессе', en: 'In Progress' },
  'status.failed': { ru: 'Неудача', en: 'Failed' },
  
  // Common
  'common.no_data': { ru: 'Нет данных', en: 'No data available' },
  'common.loading': { ru: 'Загрузка...', en: 'Loading...' },
  'common.error': { ru: 'Ошибка', en: 'Error' },
  'common.success': { ru: 'Успех', en: 'Success' },
  'common.variant': { ru: 'Вариант', en: 'Variant' },
  
  // Result Page
  'result.exam_results': { ru: 'Итоги контрольной', en: 'Exam Results' },
  'result.my_result': { ru: 'Мой результат', en: 'My Result' },
  'result.not_submitted': { ru: 'Контрольная ещё не сдана. Завершите задания и нажмите «Завершить и получить оценку» на странице контрольной.', en: 'Exam not yet submitted. Complete tasks and click "Finish and Get Grade" on the assignment page.' },
  'result.detail_stats': { ru: 'Детальная статистика', en: 'Detailed Statistics' },
  'result.accuracy': { ru: 'Точность', en: 'Accuracy' },
  'result.independence': { ru: 'Самостоятельность', en: 'Independence' },
  'result.auto_final': { ru: 'Авто-итог', en: 'Auto Final' },
  'result.tasks_completed': { ru: 'Заданий выполнено', en: 'Tasks Completed' },
  'result.progress': { ru: 'Прогресс', en: 'Progress' },
  'result.teacher_adjustment': { ru: 'Корректировка преподавателя', en: 'Teacher Adjustment' },
  'result.independence_flags': { ru: 'Индекс самостоятельности — замечания', en: 'Independence Index — Notes' },
  'result.current_progress': { ru: 'Текущий прогресс', en: 'Current Progress' },
  'result.progress_timeline': { ru: 'Ваша временная шкала прогресса', en: 'Your Progress Timeline' },
  'result.activity_analysis': { ru: 'Анализ вашей активности', en: 'Your Activity Analysis' },
  'result.activity_days_hours': { ru: 'Активность по дням и часам', en: 'Activity by Days and Hours' },
  'result.tasks': { ru: 'Задания', en: 'Tasks' },
  'result.show_answers': { ru: 'Показать мои ответы', en: 'Show My Answers' },
  'result.hide_answers': { ru: 'Скрыть ответы', en: 'Hide Answers' },
  'result.loading_answers': { ru: 'Загрузка...', en: 'Loading...' },
  'result.no_answers': { ru: 'Нет записей ответов для этого задания', en: 'No answer records for this task' },
  'result.step': { ru: 'Шаг', en: 'Step' },
  'result.correct': { ru: 'Верно', en: 'Correct' },
  'result.incorrect': { ru: 'Неверно', en: 'Incorrect' },
  'result.question': { ru: 'Вопрос', en: 'Question' },
  'result.my_answer': { ru: 'Мой ответ', en: 'My Answer' },
  'result.correct_answer': { ru: 'Правильный ответ', en: 'Correct Answer' },
  'result.feedback': { ru: 'Обратная связь', en: 'Feedback' },
  'result.no_answer': { ru: 'Нет ответа', en: 'No answer' },
  'answer.seconds': { ru: 'сек', en: 'sec' },
  
  // LoginPage
  'login.title': { ru: 'Вход', en: 'Login' },
  'login.subtitle': { ru: 'Студенты проходят контрольную, преподаватель смотрит журнал и оценки.', en: 'Students take the exam, teacher reviews grades and journal.' },
  'login.credentials': { ru: 'Преподаватель: teacher@example.com / teacher123', en: 'Teacher: teacher@example.com / teacher123' },
  'login.register_link': { ru: 'Зарегистрироваться студентом', en: 'Register as Student' },
  'login.tusur': { ru: 'Войти через ТУСУР', en: 'Login via TUSUR' },
  'login.tusur_unavailable': { ru: 'Вход через ТУСУР временно недоступен. Пожалуйста, используйте обычный вход.', en: 'TUSUR login temporarily unavailable. Please use regular login.' },
  
  // WelcomePage
  'welcome.title': { ru: 'Добро пожаловать!', en: 'Welcome!' },
  'welcome.subtitle': { ru: 'CS ProcessCheck - система для проведения контрольных работ', en: 'CS ProcessCheck - Exam system' },
  
  // AssignmentPage
  'assignment.title': { ru: 'Контрольная работа', en: 'Assignment' },
  'assignment.finish': { ru: 'Завершить и получить оценку', en: 'Finish and Get Grade' },
  'assignment.confirm': { ru: 'Вы уверены? После завершения вы не сможете изменить ответы.', en: 'Are you sure? After completion you cannot change answers.' },
  
  // TaskPage
  'task.answer': { ru: 'Ответить', en: 'Submit Answer' },
  'task.next': { ru: 'Следующий шаг', en: 'Next Step' },
  
  // AboutPage
  'about.title': { ru: 'О системе', en: 'About' },
  
  // RegisterPage
  'register.title': { ru: 'Регистрация студента', en: 'Student Registration' },
  'register.description': { ru: 'День и месяц нужны для параметров контрольной: x = d + m + 40 и вероятности 0.d / 0.m.', en: 'Day and month are needed for exam parameters: x = d + m + 40 and probability 0.d / 0.m.' },
  'register.full_name': { ru: 'ФИО', en: 'Full Name' },
  'register.group': { ru: 'Группа', en: 'Group' },
  'register.birthday': { ru: 'День рождения', en: 'Birthday' },
  'register.birth_month': { ru: 'Месяц рождения', en: 'Birth Month' },
  'register.student_ticket': { ru: 'Номер студбилета', en: 'Student Ticket Number' },
  'register.ticket_placeholder': { ru: 'для варианта теории', en: 'for theory variant' },
  'register.creating': { ru: 'Создаём...', en: 'Creating...' },
  'register.create_account': { ru: 'Создать аккаунт', en: 'Create Account' },
  'register.has_account': { ru: 'Уже есть аккаунт', en: 'Already have an account' },
  'register.error': { ru: 'Ошибка регистрации', en: 'Registration error' },
  
  // WelcomePage
  'welcome.diploma': { ru: 'Дипломный проект', en: 'Diploma Project' },
  'welcome.auto_check': { ru: 'Автоматическая проверка контрольной по информатике', en: 'Automated Computer Science Exam Checking' },
  'welcome.description': { ru: 'Система ведёт студента по шагам решения, проверяет алгоритм и промежуточные ответы и фиксирует телеметрию для оценки самостоятельности.', en: 'The system guides students through solution steps, checks algorithms and intermediate answers, and records telemetry for independence assessment.' },
  'welcome.view_result': { ru: 'Смотреть результат', en: 'View Result' },
  'welcome.continue_exam': { ru: 'Продолжить контрольную', en: 'Continue Exam' },
  'welcome.start_exam': { ru: 'Начать контрольную', en: 'Start Exam' },
  'welcome.instructions': { ru: 'Инструкция', en: 'Instructions' },
  'welcome.progress_details': { ru: 'Детали прогресса', en: 'Progress Details' },
  'welcome.all_tasks': { ru: 'Все задания', en: 'All Tasks' },
  'welcome.continue': { ru: 'Продолжить →', en: 'Continue →' },
  'welcome.step_check': { ru: 'Пошаговая проверка', en: 'Step-by-Step Checking' },
  'welcome.step_check_desc': { ru: 'Каждый шаг проверяется на сервере без подсказок с ответами.', en: 'Each step is checked on the server without answer hints.' },
  'welcome.attempt_limit': { ru: 'Лимит попыток', en: 'Attempt Limit' },
  'welcome.attempt_limit_desc': { ru: 'Защита от подбора ответа на одном шаге.', en: 'Protection against answer guessing on a single step.' },
  'welcome.independence_index': { ru: 'Индекс самостоятельности', en: 'Independence Index' },
  'welcome.independence_index_desc': { ru: 'Ошибки, скорость, вставки и уходы со страницы.', en: 'Errors, speed, paste events, and page leaves.' },
  'welcome.submitted': { ru: 'сдано', en: 'submitted' },
  'welcome.grade': { ru: 'оценка', en: 'grade' },
  
  // Errors
  'error.login': { ru: 'Ошибка входа', en: 'Login error' },
  'error.load_failed': { ru: 'Не удалось загрузить', en: 'Failed to load' },
  
  // AssignmentPage
  'assignment.submitted_success': { ru: 'Контрольная сдана. Оценка', en: 'Assignment submitted. Grade' },
  'assignment.continue_incomplete': { ru: 'Продолжайте невыполненные задания', en: 'Continue incomplete tasks' },
  'assignment.variant': { ru: 'Вариант', en: 'Variant' },
  'assignment.completed': { ru: 'Выполнено', en: 'Completed' },
  'assignment.submitting': { ru: 'Отправляем...', en: 'Submitting...' },
  'assignment.overall_progress': { ru: 'Общий прогресс', en: 'Overall Progress' },
  'assignment.parameters': { ru: 'Параметры:', en: 'Parameters:' },
  'assignment.incomplete_highlight': { ru: 'Остались задания в процессе — выделены ниже.', en: 'Incomplete tasks remain — highlighted below.' },
  'assignment.steps': { ru: 'шагов', en: 'steps' },
  
  // TaskPage
  'task.steps_completed': { ru: 'шагов выполнено', en: 'steps completed' },
  'task.of': { ru: 'из', en: 'of' },
  'task.points': { ru: 'баллов', en: 'points' },
  'task.attempts_remaining': { ru: 'Попыток осталось', en: 'Attempts remaining' },
  'task.unlimited': { ru: 'безлимитно', en: 'unlimited' },
  'task.paste_warning': { ru: 'Вставка текста. Учтено при проверке самостоятельности.', en: 'Text paste. Recorded for independence check.' },
  'task.copy_warning': { ru: 'Копирование. Учтено при проверке самостоятельности.', en: 'Copying. Recorded for independence check.' },
  'task.step_title': { ru: 'Шаг', en: 'Step' },
  'task.answer_placeholder': { ru: 'Введите ваш ответ...', en: 'Enter your answer...' },
  'task.checking': { ru: 'Проверяем...', en: 'Checking...' },
  'task.correct_answer': { ru: 'Правильно!', en: 'Correct!' },
  'task.incorrect_answer': { ru: 'Неправильно. Попробуйте ещё раз.', en: 'Incorrect. Try again.' },
  'task.no_attempts': { ru: 'Попыток не осталось. Правильный ответ:', en: 'No attempts remaining. Correct answer:' },
  
  // AdminDashboard
  'admin.title': { ru: 'Панель преподавателя', en: 'Teacher Panel' },
  'admin.loading': { ru: 'Загрузка данных...', en: 'Loading data...' },
  'admin.no_data': { ru: 'Нет данных для отображения', en: 'No data to display' },
  'admin.export_success': { ru: 'Экспорт успешен', en: 'Export successful' },
  'admin.export_error': { ru: 'Ошибка экспорта', en: 'Export error' },
  'admin.adjustment_saved': { ru: 'Корректировка сохранена', en: 'Adjustment saved' },
  'admin.adjustment_error': { ru: 'Ошибка сохранения корректировки', en: 'Error saving adjustment' },
  'admin.student': { ru: 'Студент', en: 'Student' },
  'admin.group': { ru: 'Группа', en: 'Group' },
  'admin.variant': { ru: 'Вариант', en: 'Variant' },
  'admin.status': { ru: 'Статус', en: 'Status' },
  'admin.score': { ru: 'Оценка', en: 'Score' },
  'admin.independence': { ru: 'Самостоятельность', en: 'Independence' },
  'admin.actions': { ru: 'Действия', en: 'Actions' },
  'admin.view_details': { ru: 'Просмотр деталей', en: 'View details' },
  'admin.adjust_score': { ru: 'Скорректировать оценку', en: 'Adjust score' },
  'admin.view_journal': { ru: 'Просмотр журнала', en: 'View journal' },
  'admin.download_pdf': { ru: 'Скачать PDF', en: 'Download PDF' },
  'admin.confirm_adjustment': { ru: 'Подтвердить корректировку', en: 'Confirm adjustment' },
  'admin.adjustment_reason': { ru: 'Причина корректировки', en: 'Adjustment reason' },
  'admin.submit_adjustment': { ru: 'Отправить корректировку', en: 'Submit adjustment' },
  
  // Components
  'component.copy': { ru: 'Копировать', en: 'Copy' },
  'component.paste': { ru: 'Вставить', en: 'Paste' },
  'component.loading': { ru: 'Загрузка...', en: 'Loading...' },
  'component.no_data': { ru: 'Нет данных', en: 'No data' },
  'component.error': { ru: 'Ошибка', en: 'Error' },
  
  // TaskPage
  'task.error_load': { ru: 'Ошибка загрузки задания', en: 'Task load error' },
  'task.error_check': { ru: 'Ошибка проверки', en: 'Check error' },
  'task.finish_remaining': { ru: 'Завершите оставшиеся задания', en: 'Complete remaining tasks' },
  'task.back_to_list': { ru: '← К списку заданий', en: '← Back to task list' },
  'task.next_task': { ru: 'Следующее задание →', en: 'Next task →' },
  'task.completed': { ru: 'Задание завершено', en: 'Task completed' },
  'task.correct': { ru: 'Правильно', en: 'Correct' },
  'task.incorrect': { ru: 'Неправильно', en: 'Incorrect' },
  'task.correct_result': { ru: 'Правильный итог:', en: 'Correct result:' },
  'task.step_history': { ru: 'История шагов', en: 'Step history' },
  'task.no_steps_yet': { ru: 'Пока нет проверенных шагов.', en: 'No checked steps yet.' },
  
  // SubmitAssignmentModal
  'modal.incomplete_title': { ru: 'Контрольная решена не до конца', en: 'Assignment not fully completed' },
  'modal.incomplete_message': { ru: 'У вас остались задания в процессе:', en: 'You have incomplete tasks:' },
  'modal.incomplete_message2': { ru: 'из', en: 'of' },
  'modal.incomplete_confirm': { ru: 'Вы уверены, что хотите завершить и сдать работу?', en: 'Are you sure you want to finish and submit?' },
  'modal.cancel_continue': { ru: 'Нет, продолжить', en: 'No, continue' },
  'modal.yes_finish': { ru: 'Да, завершить', en: 'Yes, finish' },
  
  // Language toggle
  'lang.switch_en': { ru: 'Switch to English', en: 'Switch to English' },
  'lang.switch_ru': { ru: 'Переключить на русский', en: 'Switch to Russian' },
  
  // DeadlinePanel
  'deadline.close': { ru: 'Закрыть', en: 'Close' },
  
  // Breadcrumbs
  'breadcrumbs.navigation': { ru: 'Навигация', en: 'Navigation' },
  
  // JournalModal
  'journal.close': { ru: 'Закрыть', en: 'Close' },
  
  // GlobalProgressBar
  'progress.executing': { ru: 'Выполняется:', en: 'Executing:' },
  'progress.assignment': { ru: 'Прогресс контрольной', en: 'Assignment Progress' },
  
  // GroupBarChart
  'chart.no_data': { ru: 'Нет сданных работ для графика.', en: 'No submitted works for chart.' },
  
  // ParticleBackground (comment only, not critical for UI)
  // 'particle.generate': { ru: 'Генерируем частицы', en: 'Generating particles' },
  
  // AchievementBadge
  'achievement.title': { ru: 'Достижения', en: 'Achievements' },
  'achievement.new': { ru: 'Новое достижение!', en: 'New achievement!' },
  'achievement.unlock': { ru: 'Разблокировано:', en: 'Unlocked:' },
  'achievement.first_complete': { ru: 'Первая сдача', en: 'First submission' },
  'achievement.all_complete': { ru: 'Все задания', en: 'All tasks' },
  'achievement.perfect_score': { ru: 'Идеальный результат', en: 'Perfect score' },
  'achievement.speed_master': { ru: 'Мастер скорости', en: 'Speed master' },
  'achievement.count': { ru: 'У вас', en: 'You have' },
  'achievement.achievements': { ru: 'достижений', en: 'achievements' },
  'achievement.streak': { ru: 'Стreak:', en: 'Streak:' },
  'achievement.days': { ru: 'дней', en: 'days' },
  'achievement.best': { ru: 'Лучшее:', en: 'Best:' },
  'achievement.notification': { ru: 'Новое достижение!', en: 'New achievement!' },
  
  // SmartTooltip
  'tooltip.error': { ru: 'Ошибка', en: 'Error' },
  'tooltip.warning': { ru: 'Предупреждение', en: 'Warning' },
  'tooltip.success': { ru: 'Успех', en: 'Success' },
  'tooltip.info': { ru: 'Информация', en: 'Information' },
  'tooltip.suggestions': { ru: 'Рекомендации:', en: 'Suggestions:' },
  
  // TusurCallbackPage
  'tusur.not_configured': { ru: 'OAuth вход через ТУСУР не сконфигурирован. Пожалуйста, используйте обычный вход.', en: 'TUSUR OAuth login is not configured. Please use regular login.' },
  'tusur.no_code': { ru: 'Код авторизации не получен', en: 'Authorization code not received' },
  'tusur.auth_error': { ru: 'Ошибка авторизации через ТУСУР. Пожалуйста, попробуйте обычный вход.', en: 'TUSUR authorization error. Please try regular login.' },
  'tusur.error_title': { ru: 'Ошибка авторизации', en: 'Authorization error' },
  'tusur.back_to_login': { ru: 'Вернуться на страницу входа', en: 'Return to login page' },
  
  // DashboardStats
  'stats.students': { ru: 'Студентов', en: 'Students' },
  'stats.submitted': { ru: 'Сдано работ', en: 'Submitted works' },
  'stats.average_score': { ru: 'Средний балл', en: 'Average score' },
  'stats.pending': { ru: 'Ожидает оценки', en: 'Pending grading' },
  
  // StepProgressIndicator
  'step.task_progress': { ru: 'Прогресс задания', en: 'Task progress' },
  'step.steps': { ru: 'шагов', en: 'steps' },
  'step.attempts': { ru: 'Попытки:', en: 'Attempts:' },
  'step.remaining': { ru: 'осталось', en: 'remaining' },
  'step.minutes_left': { ru: 'мин', en: 'min' },
  'step.completed': { ru: 'выполнено', en: 'completed' },
  
  // ActivityHeatMap
  'heatmap.activity': { ru: 'Активность', en: 'Activity' },
  'heatmap.avg_activity': { ru: 'Средняя активность', en: 'Average activity' },
  'heatmap.peak_hours': { ru: 'Пиковые часы', en: 'Peak hours' },
  'heatmap.active_days': { ru: 'Дней активности', en: 'Active days' },
  'heatmap.no_activity': { ru: 'Нет активности', en: 'No activity' },
  'heatmap.low': { ru: 'Низкая', en: 'Low' },
  'heatmap.medium': { ru: 'Средняя', en: 'Medium' },
  'heatmap.high': { ru: 'Высокая', en: 'High' },
  'heatmap.very_high': { ru: 'Очень высокая', en: 'Very high' },
  'heatmap.activity_label': { ru: 'Активность:', en: 'Activity:' },
  'heatmap.excellent_activity': { ru: 'Отличная активность! Вы очень продуктивны.', en: 'Excellent activity! You are very productive.' },
  'heatmap.good_activity': { ru: 'Хорошая активность. Продолжайте в том же духе!', en: 'Good activity. Keep it up!' },
  'heatmap.average_activity_msg': { ru: 'Средняя активность. Попробуйте увеличить рабочие часы.', en: 'Average activity. Try to increase working hours.' },
  'heatmap.low_activity_msg': { ru: 'Низкая активность. Рекомендуется более регулярная работа.', en: 'Low activity. More regular work is recommended.' },
  'heatmap.no_activity_label': { ru: 'Нет', en: 'None' },
  
  // StudentAnalytics
  'analytics.student_analytics': { ru: 'Аналитика студента', en: 'Student analytics' },
  'analytics.average_score': { ru: 'Средний балл', en: 'Average score' },
  'analytics.completed_assignments': { ru: 'Выполнено заданий', en: 'Completed assignments' },
  'analytics.total_time': { ru: 'Общее время', en: 'Total time' },
  'analytics.time_distribution': { ru: 'Распределение времени по дням', en: 'Time distribution by day' },
  'analytics.category_performance': { ru: 'Производительность по категориям', en: 'Performance by category' },
};

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>('ru');

  const t = (key: string): string => {
    return translations[key]?.[language] || translations[key]?.ru || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage outside provider');
  return ctx;
}

import { createContext, useContext, useEffect, useState } from 'react';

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

  'nav.training': { ru: 'Тренировка', en: 'Training' },
  'welcome.training': { ru: 'Тренироваться', en: 'Practice' },
  'training.eyebrow': { ru: 'Режим тренировки', en: 'Training mode' },
  'training.title': { ru: 'Тренировка по заданиям контрольной', en: 'Practice assignment tasks' },
  'training.description': { ru: 'Здесь можно прорешивать задания сколько угодно раз. Каждая новая попытка получает сгенерированные входные данные и не влияет на оценку контрольной.', en: 'Here you can solve tasks as many times as you want. Each new run gets generated input data and does not affect your assignment grade.' },
  'training.unlimited_title': { ru: 'Без ограничений', en: 'Unlimited attempts' },
  'training.unlimited_text': { ru: 'Ошибки не уменьшают оценку, а шаг можно повторять до правильного решения.', en: 'Mistakes do not reduce your grade, and each step can be retried until solved.' },
  'training.generated_title': { ru: 'Новые данные', en: 'Generated data' },
  'training.generated_text': { ru: 'При каждом запуске меняются x, вероятности, двоичное число и другие входные параметры.', en: 'Each start changes x, probabilities, the binary number, and other input parameters.' },
  'training.safe_title': { ru: 'Отдельно от контрольной', en: 'Separate from assignment' },
  'training.safe_text': { ru: 'Тренировка не создаёт попытку в журнале преподавателя и не влияет на индекс самостоятельности.', en: 'Training does not create a teacher-journal attempt and does not affect the independence index.' },
  'training.practice': { ru: 'Тренировка', en: 'Practice' },
  'training.new_variant_each_start': { ru: 'новые данные при запуске', en: 'new data on each start' },
  'training.load_error': { ru: 'Не удалось загрузить тренировку', en: 'Failed to load training mode' },
  'training.back_to_training': { ru: '← К тренировке', en: '← Back to training' },
  'training.new_variant': { ru: 'Новый вариант', en: 'New variant' },
  'training.training_notice': { ru: 'Это тренировочный режим: попытки не ограничены, результат не попадёт в журнал контрольной.', en: 'This is training mode: attempts are unlimited and the result is not added to the assignment journal.' },
  'training.task_completed': { ru: 'Тренировочное задание выполнено', en: 'Training task completed' },
  'training.solve_again': { ru: 'Решить ещё раз с новыми данными', en: 'Solve again with new data' },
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
  'status.manual_review': { ru: 'На ручной проверке', en: 'Manual review' },
  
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
  'login.credentials': { ru: 'Демо-преподаватель задаётся в .env: TEACHER_EMAIL / TEACHER_PASSWORD', en: 'Demo teacher is configured in .env: TEACHER_EMAIL / TEACHER_PASSWORD' },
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
  'register.description': { ru: 'Заполните основные данные. Вариант контрольной будет сгенерирован автоматически.', en: 'Fill in the basic data. The assignment variant will be generated automatically.' },
  'register.full_name': { ru: 'ФИО', en: 'Full Name' },
  'register.group': { ru: 'Группа', en: 'Group' },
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
  'task.manual_review': { ru: 'Ответ сохранён для ручной проверки', en: 'Answer saved for manual review' },
  'task.manual_review_result': { ru: 'Статус:', en: 'Status:' },
  'task.correct': { ru: 'Правильно', en: 'Correct' },
  'task.incorrect': { ru: 'Неправильно', en: 'Incorrect' },
  'task.needs_review': { ru: 'Нужна ручная проверка', en: 'Needs manual review' },
  'task.correct_result': { ru: 'Правильный ответ:', en: 'Correct result:' },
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

  'analytics.best_category': { ru: 'Лучшая категория:', en: 'Best category:' },
  'mini.tooltip': { ru: 'Нажмите, чтобы увидеть все задания с их прогрессом', en: 'Click to see all tasks and their progress' },
  'mini.suggestion_nav': { ru: 'Используйте для быстрой навигации между заданиями', en: 'Use it for quick navigation between tasks' },
  'mini.suggestion_progress': { ru: 'Следите за прогрессом каждого задания в реальном времени', en: 'Track each task progress in real time' },
  'mini.suggestion_click': { ru: 'Кликните на задание для перехода к нему', en: 'Click a task to open it' },
  'mini.title': { ru: 'Мини-превью заданий', en: 'Task mini-preview' },
  'analytics.activity_streak': { ru: 'Серия активности', en: 'Activity streak' },

  // Additional localized UI
  'common.minutes_short': { ru: 'мин', en: 'min' },
  'common.seconds_short': { ru: 'сек.', en: 'sec.' },
  'common.of': { ru: 'из', en: 'of' },
  'common.all': { ru: 'Все', en: 'All' },
  'common.open': { ru: 'открыта', en: 'open' },
  'common.closed': { ru: 'закрыта', en: 'closed' },
  'common.saving': { ru: 'Сохраняем...', en: 'Saving...' },
  'common.search': { ru: 'Поиск', en: 'Search' },
  'sidebar.deadline': { ru: 'Дедлайн', en: 'Deadline' },
  'sidebar.expired': { ru: 'Истекло', en: 'Expired' },
  'sidebar.time_expired': { ru: 'Время истекло', en: 'Time expired' },
  'sidebar.urgent': { ru: 'Срочно!', en: 'Urgent!' },
  'sidebar.time_available': { ru: 'Время есть', en: 'Time available' },
  'sidebar.progress': { ru: 'Прогресс', en: 'Progress' },
  'sidebar.tasks': { ru: 'заданий', en: 'tasks' },
  'status.not_started': { ru: 'Не начато', en: 'Not started' },
  'status.ready': { ru: 'Готово', en: 'Ready' },
  'telemetry.title': { ru: '📊 Анализ телеметрии', en: '📊 Telemetry analysis' },
  'telemetry.no_data': { ru: 'Нет телеметрических данных для анализа.', en: 'No telemetry data available for analysis.' },
  'telemetry.total_events': { ru: 'Всего событий', en: 'Total events' },
  'telemetry.paste': { ru: 'Вставки (paste)', en: 'Paste events' },
  'telemetry.blur': { ru: 'Уходы со страницы (blur)', en: 'Page leave events' },
  'telemetry.duration': { ru: 'Длительность', en: 'Duration' },
  'telemetry.event_distribution': { ru: 'Распределение по типам событий', en: 'Event type distribution' },
  'telemetry.by_tasks': { ru: 'Анализ по задачам', en: 'Task analysis' },
  'telemetry.timeline': { ru: 'Хронология событий', en: 'Event timeline' },
  'telemetry.events': { ru: 'событий', en: 'events' },
  'telemetry.shown_last': { ru: 'Показаны последние 10 из', en: 'Showing last 10 of' },
  'answers.show_path': { ru: 'Показать ход решения', en: 'Show solution process' },
  'answers.hide_path': { ru: 'Скрыть ход решения', en: 'Hide solution process' },
  'answers.report_prefix': { ru: 'Диагностический отчёт: верно', en: 'Diagnostic report: correct' },
  'answers.report_middle': { ru: 'из', en: 'of' },
  'answers.report_suffix': { ru: 'шагов. Видно, на каком этапе алгоритма возникла ошибка.', en: 'steps. It shows where the algorithm failed.' },
  'answers.task': { ru: 'Задание:', en: 'Task:' },
  'answers.student_answer': { ru: 'Ответ студента:', en: 'Student answer:' },
  'answers.expected': { ru: 'Проверочное значение:', en: 'Expected value:' },
  'answers.explanation': { ru: 'Пояснение:', en: 'Explanation:' },
  'answers.feedback': { ru: 'Комментарий системы:', en: 'System feedback:' },
  'answers.step_type.choice': { ru: 'выбор алгоритма', en: 'algorithm choice' },
  'answers.step_type.fields': { ru: 'расчётные поля', en: 'calculation fields' },
  'answers.step_type.token_order': { ru: 'сборка токенов', en: 'token assembly' },
  'answers.step_type.remainder_order': { ru: 'сборка ответа из остатков', en: 'remainder answer assembly' },
  'answers.step_type.symbol_order': { ru: 'сортировка токенов', en: 'token sorting' },
  'answers.step_type.split_index': { ru: 'визуальное разбиение', en: 'visual split' },
  'answers.step_type.division_table': { ru: 'таблица деления', en: 'division table' },
  'answers.step_type.coverage_table': { ru: 'покрытие Хэмминга', en: 'Hamming coverage' },
  'answers.step_type.bit_table': { ru: 'таблица битов', en: 'bit table' },
  'answers.step_type.code_map': { ru: 'кодовая таблица', en: 'code table' },
  'answers.step_type.essay': { ru: 'теоретический ответ', en: 'theoretical answer' },
  'step.words': { ru: 'Слов:', en: 'Words:' },
  'step.minimum': { ru: 'минимум', en: 'minimum' },
  'step.formula': { ru: 'Формула для расчёта', en: 'Calculation formula' },
  'step.click_to_remove': { ru: 'Нажмите, чтобы удалить', en: 'Click to remove' },
  'step.token_hint': { ru: 'Нажимайте на карточки, чтобы собрать порядок', en: 'Click cards to assemble the order' },
  'step.clear_all': { ru: 'Очистить всё', en: 'Clear all' },
  'step.split_here': { ru: 'Разделить здесь', en: 'Split here' },
  'step.group0': { ru: 'Группа 0', en: 'Group 0' },
  'step.group1': { ru: 'Группа 1', en: 'Group 1' },
  'step.not_selected': { ru: 'не выбрана', en: 'not selected' },
  'step.next_row_hint': { ru: 'Следующая строка появляется только после ввода частного в текущей строке.', en: 'The next row appears only after entering the quotient in the current row.' },
  'step.dividend': { ru: 'Делимое', en: 'Dividend' },
  'step.base': { ru: 'Основание', en: 'Base' },
  'step.quotient': { ru: 'Частное', en: 'Quotient' },
  'step.remainder': { ru: 'Остаток', en: 'Remainder' },
  'step.bit': { ru: 'Бит', en: 'Bit' },
  'step.weight': { ru: 'Вес разряда', en: 'Position weight' },
  'step.contribution': { ru: 'Вклад бита', en: 'Bit contribution' },
  'step.final_sum': { ru: 'Итоговая сумма', en: 'Final sum' },
  'step.parity_bit': { ru: 'Контрольный бит', en: 'Parity bit' },
  'step.split_tree': { ru: 'Опора на предыдущие разбиения', en: 'Reference: previous splits' },
  'step.split_tree_empty': { ru: 'После правильных разбиений здесь появится дерево решения.', en: 'After correct splits, the solution tree will appear here.' },
  'step.symbol': { ru: 'Символ', en: 'Symbol' },
  'step.probability': { ru: 'Вероятность', en: 'Probability' },
  'step.code': { ru: 'Код', en: 'Code' },
  'step.actions': { ru: 'Действия', en: 'Actions' },
  'step.click_to_invert': { ru: 'Нажмите, чтобы инвертировать бит', en: 'Click to invert the bit' },
  'step.syndrome': { ru: 'Синдром', en: 'Syndrome' },
  'step.error_position': { ru: 'Ошибочная позиция', en: 'Error position' },
  'step.sequence_comma': { ru: 'Последовательность через запятую', en: 'Comma-separated sequence' },
  'step.left_group': { ru: 'Левая группа', en: 'Left group' },
  'step.right_group': { ru: 'Правая группа', en: 'Right group' },
  'step.code_table': { ru: 'Кодовая таблица', en: 'Code table' },
  'step.draft_restored': { ru: 'Восстановлен черновик из браузера', en: 'Draft restored from browser' },
  'step.draft_saved': { ru: 'Черновик сохраняется автоматически', en: 'Draft is saved automatically' },
  'step.theory_answer': { ru: 'Ответ на теоретический вопрос', en: 'Answer to the theoretical question' },
  'step.theory_answer_placeholder': { ru: 'Напишите развёрнутый ответ: раскройте основные понятия, принцип работы, назначение и ключевые особенности.', en: 'Write a detailed answer: explain the key concepts, operating principle, purpose and main features.' },
  'step.llm_theory_note': { ru: 'Ответ проверяется локальной моделью Qwen2.5-3B-Instruct через Ollama. Балл выставляется backend после анализа текста.', en: 'The answer is checked by the local Qwen2.5-3B-Instruct model via Ollama. The backend assigns the result after analyzing the text.' },
  'step.intro': { ru: 'Введение', en: 'Introduction' },
  'step.theses': { ru: 'Тезисы', en: 'Theses' },
  'step.arguments': { ru: 'Аргументы', en: 'Arguments' },
  'step.conclusion': { ru: 'Вывод', en: 'Conclusion' },
  'step.exhausted': { ru: 'Лимит попыток на этом шаге исчерпан. Вернитесь к контрольной или обратитесь к преподавателю.', en: 'The attempt limit for this step has been reached. Return to the assignment or contact the teacher.' },
  'step.checking': { ru: 'Проверяем...', en: 'Checking...' },
  'step.check_step': { ru: 'Проверить шаг', en: 'Check step' },
  'admin.control_section': { ru: 'Проведение контрольной', en: 'Assignment control' },
  'admin.availability_timer': { ru: 'Доступность и таймер', en: 'Availability and timer' },
  'admin.control_hint': { ru: 'Новые попытки создаются только после открытия контрольной и наступления указанного времени. Длительность применяется к новым попыткам студентов.', en: 'New attempts are created only after the assignment is opened and the specified time has arrived. Duration applies to new student attempts.' },
  'admin.open_assignment': { ru: 'Открыть контрольную для студентов', en: 'Open assignment for students' },
  'admin.available_from': { ru: 'Доступна с', en: 'Available from' },
  'admin.duration_minutes': { ru: 'Время на выполнение, минут', en: 'Time limit, minutes' },
  'admin.save_settings': { ru: 'Сохранить параметры', en: 'Save settings' },
  'admin.currently': { ru: 'Сейчас:', en: 'Current:' },
  'admin.duration': { ru: 'длительность', en: 'duration' },
  'admin.group_summary_title': { ru: 'Сводка по группам', en: 'Group summary' },
  'admin.search_placeholder': { ru: 'Поиск по ФИО или email', en: 'Search by full name or email' },
  'admin.all': { ru: 'Все', en: 'All' },
  'admin.final': { ru: 'Итог', en: 'Final' },
  'admin.grade': { ru: 'Оценка', en: 'Grade' },
  'admin.journal': { ru: 'Журнал', en: 'Journal' },
  'admin.auto': { ru: 'авто', en: 'auto' },
  'admin.grade_adjustment': { ru: 'Корректировка оценки', en: 'Grade adjustment' },
  'admin.final_percent': { ru: 'Итоговый %', en: 'Final %' },
  'admin.comment': { ru: 'Комментарий', en: 'Comment' },
  'admin.reset': { ru: 'Сбросить', en: 'Reset' },
  'admin.steps': { ru: 'Шаги', en: 'Steps' },
  'admin.telemetry': { ru: 'Телеметрия', en: 'Telemetry' },
  'admin.manual_accept': { ru: 'Принять', en: 'Accept' },
  'admin.manual_reject': { ru: 'Отклонить', en: 'Reject' },
  'admin.manual_saved': { ru: 'Ручная проверка сохранена', en: 'Manual review saved' },
  'admin.manual_save_error': { ru: 'Не удалось сохранить ручную проверку', en: 'Failed to save manual review' },
  'about.how_to_use': { ru: 'Как пользоваться ProcessCheck', en: 'How to use ProcessCheck' },
  'about.short_guide': { ru: 'Краткое руководство для студента перед контрольной.', en: 'A short student guide before the assignment.' },
  'about.start_title': { ru: 'Начните контрольную', en: 'Start the assignment' },
  'about.start_text': { ru: 'На главной или в разделе «Контрольная» откройте работу. Вариант (d, m, x, k) формируется автоматически по вашим данным при регистрации.', en: 'Open the assignment from the home page or the Assignment section. Your variant (d, m, x, k) is generated automatically from your registration data.' },
  'about.steps_title': { ru: 'Решайте по шагам', en: 'Solve step by step' },
  'about.steps_text': { ru: 'Каждое задание разбито на шаги: выбор алгоритма, промежуточные вычисления, итог. На шаг есть лимит попыток. Следите за таймером — за час, 30, 15 и 5 минут до конца придут напоминания.', en: 'Each task is split into steps: algorithm choice, intermediate calculations, and final answer. Each step has an attempt limit. Watch the timer: reminders appear 60, 30, 15 and 5 minutes before the end.' },
  'about.theory_title': { ru: 'Теория и черновик', en: 'Theory and draft' },
  'about.theory_text': { ru: 'Теоретический ответ пишите по разделам (введение, тезисы, аргументы, вывод). Текст автоматически сохраняется в браузере — можно обновить страницу без потери черновика.', en: 'Write the theoretical answer by sections: introduction, theses, arguments and conclusion. The text is saved automatically in the browser, so you can refresh the page without losing the draft.' },
  'about.submit_title': { ru: 'Сдайте работу', en: 'Submit the assignment' },
  'about.submit_text': { ru: 'После последнего задания нажмите «Завершить и получить оценку». Если что-то не доделано, система предупредит и подсветит задания.', en: 'After the last task, click “Finish and Get Grade”. If something is incomplete, the system will warn you and highlight the tasks.' },
  'about.result_title': { ru: 'Смотрите результат', en: 'View the result' },
  'about.result_text': { ru: 'В разделе «Мой результат» — оценка, точность, самостоятельность и список заданий. Учитываются ошибки, скорость, вставки из буфера и уходы со страницы.', en: 'The My Result section shows the grade, accuracy, independence and task list. Errors, speed, paste events and page leaves are taken into account.' },
  'about.tips_title': { ru: 'Советы', en: 'Tips' },
  'about.tip1': { ru: 'Не вставляйте готовые ответы из интернета — это снижает индекс самостоятельности.', en: 'Do not paste ready-made answers from the internet — it lowers the independence index.' },
  'about.tip2': { ru: 'Используйте степпер сверху списка заданий для быстрого перехода.', en: 'Use the stepper above the task list for quick navigation.' },
  'about.tip3': { ru: 'При сомнениях вернитесь к инструкции на этой странице.', en: 'If in doubt, return to the instructions on this page.' },

  'admin.csv_error': { ru: 'Не удалось скачать CSV', en: 'Failed to download CSV' },
  'admin.csv_loaded': { ru: 'CSV загружен', en: 'CSV downloaded' },
  'admin.pdf_error': { ru: 'Не удалось сформировать PDF', en: 'Failed to generate PDF' },
  'admin.pdf_loaded': { ru: 'PDF загружен', en: 'PDF downloaded' },
  'admin.choose_group': { ru: 'Сначала выберите группу в фильтре', en: 'Choose a group in the filter first' },
  'admin.no_group_submissions': { ru: 'Нет сданных работ в группе или ошибка сервера', en: 'No submitted assignments in the group or server error' },
  'admin.group_pdf_loaded': { ru: 'Архив PDF группы загружен', en: 'Group PDF archive downloaded' },
  'admin.score_range': { ru: 'Итог должен быть от 0 до 100', en: 'Final score must be from 0 to 100' },
  'admin.adjustment_reset': { ru: 'Корректировка сброшена', en: 'Adjustment reset' },
  'admin.duration_range': { ru: 'Длительность должна быть от 5 до 360 минут', en: 'Duration must be from 5 to 360 minutes' },
  'admin.control_saved': { ru: 'Параметры контрольной сохранены', en: 'Assignment settings saved' },
  'admin.control_save_error': { ru: 'Не удалось сохранить параметры', en: 'Failed to save settings' },
  'about.go_assignment': { ru: 'Перейти к контрольной', en: 'Go to assignment' },
};

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => (localStorage.getItem('processcheck_language') === 'en' ? 'en' : 'ru'));

  useEffect(() => {
    localStorage.setItem('processcheck_language', language);
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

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

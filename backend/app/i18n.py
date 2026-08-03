from __future__ import annotations

import re
from typing import Any

SUPPORTED_LANGS = {'ru', 'en'}

EXACT_EN: dict[str, str] = {

    'Введите развёрнутый ответ на теоретический вопрос.': 'Enter a detailed answer to the theoretical question.',
    'Ответ принят локальной LLM. ': 'Accepted by the local LLM. ',
    'Ответ проверен локальной языковой моделью.': 'The answer was checked by the local language model.',
    'Ответ требует доработки по теме.': 'The answer needs improvement on the topic.',
    'Локальная LLM недоступна. Убедитесь, что Ollama запущена и модель qwen2.5:3b-instruct загружена.': 'The local LLM is unavailable. Make sure Ollama is running and the qwen2.5:3b-instruct model is installed.',
    'Локальная LLM-проверка отключена. Ответ сохранён и требует ручной проверки преподавателем.': 'Local LLM checking is disabled. The answer has been saved and requires manual review by the teacher.',
    'Ollama сейчас недоступна. Ответ сохранён и требует ручной проверки преподавателем.': 'Ollama is currently unavailable. The answer has been saved and requires manual review by the teacher.',
    'Локальная LLM вернула некорректный ответ. Ответ сохранён и требует ручной проверки преподавателем.': 'The local LLM returned an invalid response. The answer has been saved and requires manual review by the teacher.',
    'Ответ требует ручной проверки преподавателем.': 'The answer requires manual review by the teacher.',
    'Ответ сохранён и требует ручной проверки преподавателем.': 'The answer has been saved and requires manual review by the teacher.',
    'Ollama сейчас недоступна, использована резервная локальная проверка. ': 'Ollama is currently unavailable; the fallback local check was used. ',
    'Ответ принят локальной проверкой: объём достаточный, ключевые понятия присутствуют.': 'The answer was accepted by the local check: the length is sufficient and key concepts are present.',
    'Напишите ответ': 'Write the answer',
    'Ответ на теоретический вопрос': 'Answer to the theoretical question',
    'Опишите основные принципы, устройство/механизм работы, назначение и ключевые особенности по теме вопроса.': 'Describe the main principles, structure/operating mechanism, purpose, and key features of the topic.',
    'Режим тренировки': 'Training mode',
    'Решайте задания из контрольной без ограничения попыток. Для каждого нового запуска генерируются новые входные данные.': 'Solve assignment tasks without attempt limits. New input data is generated for each new start.',
    'Перевод двоичного числа в десятичную систему': 'Convert a binary number to decimal',
    'training': 'training',
    # Common backend errors
    'Попытка не найдена': 'Attempt not found',
    'Задание не найдено': 'Task not found',
    'Попытка задания не найдена': 'Task attempt not found',
    'Контрольная уже завершена': 'The assignment has already been completed',
    'Контрольная ещё не начата': 'The assignment has not started yet',
    'Контрольная ещё не открыта преподавателем.': 'The assignment has not been opened by the teacher yet.',
    'Время контрольной истекло.': 'The assignment time has expired.',
    'Задание уже выполнено': 'The task has already been completed',
    'Все шаги уже пройдены': 'All steps have already been completed',
    'Пользователь с таким email уже существует': 'A user with this email already exists',
    'Неверный email или пароль': 'Invalid email or password',
    'Нет доступа к данным студента': 'No access to this student data',
    'Нет доступа к попытке': 'No access to this attempt',
    'Нет доступа к группе': 'No access to this group',
    'Нет сданных работ в этой группе': 'There are no submitted assignments in this group',
    'Достижения рассчитываются автоматически': 'Achievements are calculated automatically',

    # Task categories and statuses
    'Системы счисления': 'Number systems',
    'Представление чисел': 'Number representation',
    'Кодирование информации': 'Information coding',
    'Помехоустойчивое кодирование': 'Error-correcting coding',
    'Информация и сигналы': 'Information and signals',
    'Теория информатики': 'Computer science theory',
    'in_progress': 'in_progress',
    'submitted': 'submitted',
    'available': 'available',
    'completed': 'completed',
    'manual_review': 'manual_review',

    # Validation feedback
    'Проверьте введённые данные.': 'Check the entered data.',
    'Алгоритм выбран верно.': 'The algorithm is selected correctly.',
    'Выберите правильный алгоритм.': 'Select the correct algorithm.',
    'Шаг выполнен верно.': 'The step is completed correctly.',
    'Последовательность токенов собрана правильно.': 'The token sequence is assembled correctly.',
    'Проверьте порядок выбранных токенов.': 'Check the order of the selected tokens.',
    'Символы упорядочены по убыванию вероятностей.': 'Symbols are ordered by decreasing probabilities.',
    'Расположите все символы так, чтобы вероятности не возрастали слева направо.': 'Arrange all symbols so that probabilities do not increase from left to right.',
    'Разбиение выбрано корректно: суммы групп максимально близки.': 'The split is correct: group sums are as close as possible.',
    'Выберите такое место разбиения, при котором суммы вероятностей двух групп отличаются минимально.': 'Choose the split point where the two group probability sums differ the least.',
    'Таблица последовательного деления заполнена правильно.': 'The successive division table is filled in correctly.',
    'Таблица разложения по весам разрядов заполнена правильно.': 'The positional weight decomposition table is filled in correctly.',
    'Контрольные биты рассчитаны верно.': 'The parity bits are calculated correctly.',
    'Покрытие контрольных битов выбрано верно.': 'The parity-bit coverage is selected correctly.',
    'Последовательность верная.': 'The sequence is correct.',
    'Проверьте порядок элементов в последовательности.': 'Check the order of the elements in the sequence.',
    'Разбиение групп корректно.': 'The group split is correct.',
    'Разбейте список на группы с максимально близкими суммами вероятностей.': 'Split the list into groups with the closest probability sums.',
    'Кодовая таблица верна.': 'The code table is correct.',
    'Проверьте путь каждого символа по дереву разбиений: левая ветвь — 0, правая — 1.': 'Check each symbol path in the split tree: left branch is 0, right branch is 1.',
    'Кодовое слово собрано правильно.': 'The codeword is assembled correctly.',
    'Проверьте биты по позициям: данные должны остаться на своих местах, контрольные биты — из предыдущего шага.': 'Check the bits by position: data bits must stay in place, parity bits come from the previous step.',
    'Синдром, позиция ошибки и исправленное слово определены верно.': 'The syndrome, error position and corrected word are determined correctly.',
    'Проверьте синдром: его двоичное значение указывает номер ошибочной позиции, затем этот бит нужно инвертировать.': 'Check the syndrome: its binary value points to the erroneous position, then invert that bit.',
    'Теоретический ответ структурирован, разделы заполнены, ключевые понятия присутствуют.': 'The theoretical answer is structured, all sections are filled in, and key concepts are present.',
    'В ответе слишком много повторов — переформулируйте мысли своими словами.': 'The answer contains too many repetitions — rephrase the ideas in your own words.',
    'Добавьте ключевые понятия по теме': 'Add key concepts for the topic',
    'все': 'all',
    'итоговая сумма': 'final sum',

    # Number systems
    'Определите алгоритм': 'Determine the algorithm',
    'Последовательно делить на основание и записывать остатки': 'Repeatedly divide by the base and record remainders',
    'Последовательно умножать дробную часть': 'Repeatedly multiply the fractional part',
    'Заменить цифры по ASCII': 'Replace digits by ASCII codes',
    'Для целой части используется деление на основание.': 'For the integer part, division by the base is used.',
    'Заполните таблицу последовательного деления': 'Fill in the successive division table',
    'Заполните строку, затем появится следующая. Делимое новой строки формируется из введённого вами частного, поэтому его нельзя заранее списать из таблицы.': 'Fill in the current row; the next one will appear afterward. The next dividend is generated from the quotient you enter, so it cannot be copied in advance.',
    'Введите итоговое число': 'Enter the final number',
    'Прочитайте остатки снизу вверх и самостоятельно введите итоговое число. Основание системы счисления — 2; индекс основания писать не нужно.': 'Read the remainders from bottom to top and enter the final number yourself. The base is 2; do not write the base index.',
    'Прочитайте остатки снизу вверх и самостоятельно введите итоговое число. Основание системы счисления — 8; индекс основания писать не нужно.': 'Read the remainders from bottom to top and enter the final number yourself. The base is 8; do not write the base index.',
    'Прочитайте остатки снизу вверх и самостоятельно введите итоговое число. Основание системы счисления — 16; индекс основания писать не нужно.': 'Read the remainders from bottom to top and enter the final number yourself. The base is 16; do not write the base index.',
    'Ответ в системе с основанием 2': 'Answer in base 2',
    'Ответ в системе с основанием 8': 'Answer in base 8',
    'Ответ в системе с основанием 16': 'Answer in base 16',
    'Перевод 1100110011.10101₂ в десятичную': 'Convert 1100110011.10101₂ to decimal',
    'Разложить двоичное число по степеням 2.': 'Decompose the binary number by powers of 2.',
    'Выберите принцип перевода': 'Choose the conversion principle',
    'Как перевести позиционное двоичное число?': 'How should a positional binary number be converted?',
    'Разложить по степеням основания и сложить': 'Decompose by powers of the base and sum',
    'Делить число на 2': 'Divide the number by 2',
    'Применить формулу энтропии': 'Apply the entropy formula',
    'Нужна сумма цифра × основание^позиция.': 'You need the sum digit × base^position.',
    'Заполните таблицу разложения по весам разрядов': 'Fill in the positional weight decomposition table',
    'В таблице уже показан вес 2ᵏ каждого разряда. Вклад равен бит × вес.': 'The table already shows the 2ᵏ weight of each position. Contribution equals bit × weight.',

    # Two's complement
    'Вычисления в дополнительном коде': "Two's complement calculations",
    'Вычислить -x+50, -50+x, -50-x в 16-битном дополнительном коде.': "Calculate -x+50, -50+x, -50-x in 16-bit two's complement.",
    'Как получить отрицательное число?': 'How do you obtain a negative number?',
    'Выберите действие для дополнительного кода.': "Choose the operation for two's complement.",
    'Инвертировать биты и прибавить 1': 'Invert the bits and add 1',
    'Убрать знак минус': 'Remove the minus sign',
    'Умножить модуль на 2': 'Multiply the absolute value by 2',
    'Дополнительный код = инверсия + 1.': "Two's complement = inversion + 1.",
    'Инверсия бит + 1 для получения отрицательного числа': 'Bit inversion + 1 to obtain a negative number',
    '16-битный результат': '16-bit result',
    'Десятичный результат': 'Decimal result',

    # Shannon-Fano
    'Кликните на разделитель между символами так, чтобы суммы вероятностей групп были максимально близки.': 'Click the separator between symbols so that the group probability sums are as close as possible.',
    'Шеннон–Фано, средняя длина и энтропия': 'Shannon–Fano, average length and entropy',
    'Построить код, посчитать H и Lср.': 'Build the code and calculate H and Lavg.',
    'Первое действие алгоритма': 'First algorithm action',
    'Что необходимо сделать первым шагом в алгоритме Шеннона-Фано?': 'What should be done first in the Shannon–Fano algorithm?',
    'Упорядочить символы по убыванию вероятности': 'Order symbols by decreasing probability',
    'Сразу назначить двоичные коды': 'Assign binary codes immediately',
    'Алгоритм начинается с сортировки символов.': 'The algorithm starts with sorting symbols.',
    'Соберите формулу энтропии': 'Assemble the entropy formula',
    'Соберите формулу энтропии Шеннона. Некоторые токены могут оказаться лишними.': 'Assemble Shannon’s entropy formula. Some tokens may be extra.',
    'Проверка вероятностей': 'Probability check',
    'Сумма вероятностей источника должна быть равна 1.': 'The source probability sum must be equal to 1.',
    'Упорядочьте символы токенами': 'Order the symbols with tokens',
    'Перенесите карточки в порядок невозрастания вероятностей. Если вероятности равны, порядок таких символов может быть любым.': 'Move the cards into non-increasing probability order. If probabilities are equal, either order is acceptable.',
    'Отсортированный порядок: ': 'Sorted order: ',
    'Первое разбиение отсортированного списка': 'First split of the sorted list',
    'Рекурсивное разбиение левой группы': 'Recursive split of the left group',
    'Рекурсивное разбиение правой группы': 'Recursive split of the right group',
    'Соберите итоговую кодовую таблицу': 'Build the final code table',
    'Используйте дерево разбиений из предыдущих шагов: левая ветвь даёт 0, правая — 1. Коды собираются кнопками 0/1 по каждому символу.': 'Use the split tree from previous steps: the left branch gives 0, the right branch gives 1. Build each symbol code using the 0/1 buttons.',
    'Энтропия источника': 'Source entropy',
    'Вычислите энтропию источника. Допуск ±0.01': 'Calculate the source entropy. Tolerance ±0.01',
    'Формула остаётся перед глазами на шаге расчёта, чтобы не требовалось переписывать её на листочек.': 'The formula stays visible during calculation so it does not need to be copied to paper.',
    'Средняя длина кодового слова': 'Average codeword length',
    'Вычислите среднюю длину кодового слова. Допуск ±0.01': 'Calculate the average codeword length. Tolerance ±0.01',
    'Lср = Σ pᵢ · lᵢ': 'Lavg = Σ pᵢ · lᵢ',
    'lᵢ — длина кода символа, собранного на предыдущем шаге.': 'lᵢ is the length of the symbol code assembled in the previous step.',
    'Lср': 'Lavg',

    # Hamming
    'Код Хэмминга для x₂': 'Hamming code for x₂',
    'Закодировать двоичную запись x кодом Хэмминга.': 'Encode the binary representation of x using Hamming code.',
    'Позиции контрольных битов': 'Parity bit positions',
    'Контрольные биты на позициях 1,2,4,8,...': 'Parity bits are at positions 1, 2, 4, 8, ...',
    'Данные на позициях 1,2,4,8': 'Data bits are at positions 1, 2, 4, 8',
    'Позиции 2^k резервируются под контрольные биты.': 'Positions 2^k are reserved for parity bits.',
    'Количество контрольных битов': 'Number of parity bits',
    'Выберите позиции, контролируемые каждым P': 'Select the positions controlled by each P',
    'Отметьте позиции, номера которых в двоичной записи содержат соответствующий разряд.': 'Mark positions whose binary number contains the corresponding bit.',
    'Позиция Pk контролирует номера, где установлен бит k.': 'Position Pk controls numbers where bit k is set.',
    'Заполните контрольные биты в макете слова': 'Fill parity bits in the word layout',
    'Данные уже расставлены. Переключателями 0/1 заполните только контрольные позиции.': 'Data bits are already placed. Use 0/1 toggles to fill only parity positions.',
    'Контрольные биты: ': 'Parity bits: ',
    'Соберите итоговое кодовое слово по позициям': 'Assemble the final codeword by positions',
    'Данные уже зафиксированы, а контрольные позиции заполните переключателями. Это удобнее и нагляднее, чем вводить всю строку вручную.': 'Data positions are fixed; fill the parity positions with toggles. This is clearer than typing the entire string manually.',
    'Проверьте принятое слово и исправьте одиночную ошибку': 'Check the received word and correct a single error',
    'По принятому слову вычислите синдром, выберите ошибочную позицию и восстановите кодовое слово.': 'Compute the syndrome from the received word, choose the erroneous position, and restore the codeword.',
    'Синдром указывает номер ошибочной позиции, затем этот бит инвертируется.': 'The syndrome indicates the erroneous position number; then that bit is inverted.',

    # Capacity / audio
    'Пропускная способность канала связи': 'Communication channel capacity',
    'B=100 кГц, S=5 Вт, N=1 Вт.': 'B=100 kHz, S=5 W, N=1 W.',
    'Выберите формулу': 'Choose the formula',
    'Канал с шумом.': 'Noisy channel.',
    'Даны сигнал и шум, нужна формула Шеннона.': 'Signal and noise are given, so Shannon’s formula is needed.',
    'Введите отношение сигнал/шум S/N для S=5 Вт и N=1 Вт.': 'Enter the signal-to-noise ratio S/N for S=5 W and N=1 W.',
    'Отношение сигнал/шум используется в следующем шаге формулы Шеннона.': 'The signal-to-noise ratio is used in the next step of Shannon’s formula.',
    'C, бит/с': 'C, bit/s',
    'Скорость передачи оцифрованного звука': 'Digitized audio transmission rate',
    'f=8000 Гц, M=8,16,256.': 'f=8000 Hz, M=8,16,256.',
    'Биты на отсчёт': 'Bits per sample',
    'Как найти бит на отсчёт?': 'How do you find bits per sample?',
    'M уровней кодируются log₂(M) битами.': 'M levels are encoded with log₂(M) bits.',
    'бит/отсчёт = log₂(M)': 'bits/sample = log₂(M)',
    'бит/отсчёт': 'bits/sample',
    'бит/с': 'bit/s',
    '8 уровней: 24000; 16 уровней: 32000; 256 уровней: 64000 бит/с': '8 levels: 24000; 16 levels: 32000; 256 levels: 64000 bit/s',

    # Theory
    'Теоретический вопрос': 'Theoretical question',
    'Реферативный ответ с контролем ручного ввода.': 'Essay-style answer with manual input control.',
    'Формат ответа': 'Answer format',
    'Введение → тезисы → аргументы → вывод': 'Introduction → theses → arguments → conclusion',
    'Одна строка': 'One line',
    'Для проверки нужна структура.': 'A structure is required for checking.',
    'Напишите ответ': 'Write your answer',
    'Лазерный принтер и CD-ROM': 'Laser printer and CD-ROM',
    'Струйный принтер и наборно-ассоциативный кэш': 'Inkjet printer and set-associative cache',
    'Оптическая мышь и флэш-память': 'Optical mouse and flash memory',
    'Матричный принтер и ассоциативный кэш': 'Dot-matrix printer and associative cache',
    'Механическая мышь и кэш прямого отображения': 'Mechanical mouse and direct-mapped cache',
    'ЭЛТ-монитор и регистры 8086': 'CRT monitor and 8086 registers',
    'ЖК-монитор и прерывания': 'LCD monitor and interrupts',
    'Плазменный монитор и суперскалярный процессор': 'Plasma monitor and superscalar processor',
    'Сканер и конвейерное исполнение команд': 'Scanner and pipelined instruction execution',
    'Жёсткий диск и машина фон Неймана': 'Hard disk and von Neumann machine',

    # Analytics/materials
    'Много ошибочных попыток': 'Many incorrect attempts',
    'Были вставки из буфера обмена': 'Paste events were detected',
    'Были уходы со страницы': 'Page leave events were detected',
    'Первая сдача': 'First submission',
    'Контрольная работа была отправлена на проверку.': 'The assignment was submitted for grading.',
    'Отличный результат': 'Excellent result',
    'Получено не менее 90 баллов.': 'At least 90 points were achieved.',
    'Контрольная работа по информатике': 'Computer science assignment',
    'Код Хэмминга': 'Hamming code',
    'Кодирование': 'Coding',
    'Формула Шеннона': 'Shannon formula',
    'Алгоритмы перевода чисел между позиционными системами счисления.': 'Algorithms for converting numbers between positional numeral systems.',
    'Проверочные биты размещаются в позициях степеней двойки.': 'Parity bits are placed at positions that are powers of two.',
    'C = B·log₂(1 + S/N), где B — полоса пропускания канала.': 'C = B·log₂(1 + S/N), where B is the channel bandwidth.',
}

REGEX_EN: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r'^Контрольная будет доступна с (.+)$'), r'The assignment will be available from \1'),
    (re.compile(r'^Лимит попыток на этом шаге исчерпан \((\d+)\)\.$'), r'The attempt limit for this step has been reached (\1).'),
    (re.compile(r'^Проверьте поля: (.+)\. Ответ не соответствует ожидаемому значению\.$'), r'Check the fields: \1. The answer does not match the expected value.'),
    (re.compile(r'^Проверьте делимое, частное и остаток в строках: (.+)$'), r'Check dividend, quotient and remainder in rows: \1'),
    (re.compile(r'^Проверьте вклад битов и итоговую сумму: (.+)$'), r'Check bit contributions and final sum: \1'),
    (re.compile(r'^Проверьте контрольные позиции: (.+)$'), r'Check parity positions: \1'),
    (re.compile(r'^Проверьте набор контролируемых позиций для P(.+)$'), r'Check the set of positions controlled by P\1'),
    (re.compile(r'^Раздел «(.+)» слишком короткий \((\d+) слов, нужно не менее (\d+)\)\.$'), r'Section “\1” is too short (\2 words, at least \3 required).'),
    (re.compile(r'^Разделы «(.+)» и «(.+)» почти совпадают — напишите содержательный ответ\.$'), r'Sections “\1” and “\2” are almost identical — write a meaningful answer.'),
    (re.compile(r'^Общий объём ответа мал \((\d+) слов, нужно не менее (\d+)\)\.$'), r'The total answer is too short (\1 words, at least \2 required).'),
    (re.compile(r'^Добавьте ключевые понятия по теме: (.+)$'), r'Add key concepts for the topic: \1'),
    (re.compile(r'^Перевод x из десятичной в (\d+)-ю систему$'), r'Convert x from decimal to base \1'),
    (re.compile(r'^Как перевести целое десятичное число (\d+) в систему с основанием (\d+)\?$'), r'How do you convert the decimal integer \1 to base \2?'),
    (re.compile(r'^(\d+) ÷ (\d+) = (\d+), остаток (\d+)$'), r'\1 ÷ \2 = \3, remainder \4'),
    (re.compile(r'^Остатки читаются снизу вверх: (.+)$'), r'Remainders are read from bottom to top: \1'),
    (re.compile(r'^Для числа (.+)₂ укажите вклад каждого бита и итоговую сумму\. Вес разряда уже указан в таблице, отдельный столбец степеней не требуется\.$'), r'For \1₂, enter each bit contribution and the final sum. The positional weight is already shown; a separate powers column is not needed.'),
    (re.compile(r'^(.+) не представимо в 16-битном дополнительном коде$'), r'\1 cannot be represented in 16-bit two’s complement'),
    (re.compile(r'^Вычислите (.+)$'), r'Calculate \1'),
    (re.compile(r'^x = (\d+)\. Введите 16-битный результат в дополнительном коде и десятичное значение\.$'), r'x = \1. Enter the 16-bit two’s complement result and the decimal value.'),
    (re.compile(r'^(.+) = (.+), в двоичном виде: (.+)$'), r'\1 = \2, binary representation: \3'),
    (re.compile(r'^Найдите минимальное r из неравенства 2\^r ≥ m\+r\+1, где m=(\d+)\.$'), r'Find the minimum r from the inequality 2^r ≥ m+r+1, where m=\1.'),
    (re.compile(r'^m = (\d+) — количество информационных битов\.$'), r'm = \1 — number of data bits.'),
    (re.compile(r'^Кодовое слово: (.+)$'), r'Codeword: \1'),
    (re.compile(r'^Введите значение log₂\(1\+S/N\) при S/N=(.+)\. Округлите до 0\.001\.$'), r'Enter log₂(1+S/N) for S/N=\1. Round to 0.001.'),
    (re.compile(r'^На предыдущем шаге получено S/N = (.+)\.$'), r'The previous step gave S/N = \1.'),
    (re.compile(r'^Введите пропускную способность C = B·log₂\(1\+S/N\), где B=100000 Гц\.$'), r'Enter channel capacity C = B·log₂(1+S/N), where B=100000 Hz.'),
    (re.compile(r'^(\d+) уровней$'), r'\1 levels'),
    (re.compile(r'^Для (\d+) уровней вычислите количество бит на отсчёт и скорость при частоте 8000 отсчётов/с\.$'), r'For \1 levels, calculate bits per sample and the rate at 8000 samples/s.'),
    (re.compile(r'^Тема: (.+)$'), r'Topic: \1'),
    (re.compile(r'^Тема: (.+)\. Вставка отслеживается телеметрией\.$'), r'Topic: \1. Paste events are tracked by telemetry.'),
    (re.compile(r'^Структурированный ответ по теме: (.+)$'), r'Structured answer on the topic: \1'),
    (re.compile(r'^Ответ слишком короткий: (\d+) слов, нужно не менее (\d+)\.$'), r'The answer is too short: \1 words, at least \2 required.'),
    (re.compile(r'^Ответ принят локальной LLM\. (.+)$'), r'Accepted by the local LLM. \1'),
    (re.compile(r'^Ollama сейчас недоступна, использована резервная локальная проверка\. (.+)$'), r'Ollama is currently unavailable; the fallback local check was used. \1'),
    (re.compile(r'^Ответов, требующих ручной проверки: (\d+)$'), r'Answers requiring manual review: \1'),
    (re.compile(r'^Модель (.+) не найдена\. Выполните: ollama pull (.+)\. Ответ сохранён и требует ручной проверки преподавателем\.$'), r'Model \1 was not found. Run: ollama pull \2. The answer has been saved and requires manual review by the teacher.'),
    (re.compile(r'^Тема: (.+)\. Напишите развёрнутый ответ в одном поле\. Проверка выполняется локальной моделью Qwen2\.5-3B-Instruct через Ollama\.$'), r'Topic: \1. Write a detailed answer in one field. It is checked by the local Qwen2.5-3B-Instruct model via Ollama.'),
]


SECTION_EN = {
    'введение': 'introduction',
    'тезисы': 'theses',
    'аргументы': 'arguments',
    'вывод': 'conclusion',
}


def normalize_language(raw: str | None) -> str:
    if not raw:
        return 'ru'
    head = raw.split(',')[0].strip().lower()
    lang = head.split('-')[0]
    return lang if lang in SUPPORTED_LANGS else 'ru'


def translate_text(text: str, lang: str = 'ru') -> str:
    if lang != 'en' or not isinstance(text, str):
        return text
    if text in EXACT_EN:
        return EXACT_EN[text]
    replaced = text
    for ru, en in sorted(EXACT_EN.items(), key=lambda item: len(item[0]), reverse=True):
        if ru and ru in replaced:
            replaced = replaced.replace(ru, en)
    if replaced != text:
        return replaced
    for pattern, repl in REGEX_EN:
        if pattern.search(text):
            return pattern.sub(repl, text)
    return SECTION_EN.get(text, text)


def translate_payload(value: Any, lang: str = 'ru') -> Any:
    if lang != 'en':
        return value
    if isinstance(value, str):
        return translate_text(value, lang)
    if isinstance(value, list):
        return [translate_payload(item, lang) for item in value]
    if isinstance(value, tuple):
        return [translate_payload(item, lang) for item in value]
    if isinstance(value, dict):
        return {key: translate_payload(item, lang) for key, item in value.items()}
    return value

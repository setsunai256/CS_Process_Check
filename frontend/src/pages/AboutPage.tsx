import Breadcrumbs from '../components/Breadcrumbs';
import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div>
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'О системе' }]} />

      <div className="page-header">
        <div>
          <span className="eyebrow">Инструкция</span>
          <h1>Как пользоваться ProcessCheck</h1>
          <p className="muted">Краткое руководство для студента перед контрольной.</p>
        </div>
      </div>

      <div className="about-grid">
        <section className="card about-step">
          <span className="about-num">1</span>
          <h2>Начните контрольную</h2>
          <p>
            На главной или в разделе «Контрольная» откройте работу. Вариант (d, m, x, k) формируется
            автоматически по вашим данным при регистрации.
          </p>
        </section>
        <section className="card about-step">
          <span className="about-num">2</span>
          <h2>Решайте по шагам</h2>
          <p>
            Каждое задание разбито на шаги: выбор алгоритма, промежуточные вычисления, итог. На шаг
            есть лимит попыток. Следите за таймером — за час, 30, 15 и 5 минут до конца придут
            напоминания.
          </p>
        </section>
        <section className="card about-step">
          <span className="about-num">3</span>
          <h2>Теория и черновик</h2>
          <p>
            Теоретический ответ пишите по разделам (введение, тезисы, аргументы, вывод). Текст
            автоматически сохраняется в браузере — можно обновить страницу без потери черновика.
          </p>
        </section>
        <section className="card about-step">
          <span className="about-num">4</span>
          <h2>Сдайте работу</h2>
          <p>
            После последнего задания нажмите «Завершить и получить оценку». Если что-то не доделано,
            система предупредит и подсветит задания.
          </p>
        </section>
        <section className="card about-step">
          <span className="about-num">5</span>
          <h2>Смотрите результат</h2>
          <p>
            В разделе «Мой результат» — оценка, точность, самостоятельность и список заданий. Учитываются
            ошибки, скорость, вставки из буфера и уходы со страницы.
          </p>
        </section>
        <section className="card about-step about-step--accent">
          <h2>Советы</h2>
          <ul className="about-tips">
            <li>Не вставляйте готовые ответы из интернета — это снижает индекс самостоятельности.</li>
            <li>Используйте степпер сверху списка заданий для быстрого перехода.</li>
            <li>При сомнениях вернитесь к инструкции на этой странице.</li>
          </ul>
          <Link className="primary link-button" to="/assignment">
            Перейти к контрольной
          </Link>
        </section>
      </div>
    </div>
  );
}

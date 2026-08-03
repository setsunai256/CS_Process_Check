import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import AchievementSystem from './components/AchievementSystem';
import GlobalProgressBar from './components/GlobalProgressBar';
import PageTransition from './components/PageTransition';
import Layout from './components/Layout';
import AboutPage from './pages/AboutPage';
import AdminDashboard from './pages/AdminDashboard';
import AssignmentPage from './pages/AssignmentPage';
import LoginPage from './pages/LoginPage';
import MyResultPage from './pages/MyResultPage';
import RegisterPage from './pages/RegisterPage';
import TaskPage from './pages/TaskPage';
import TrainingPage from './pages/TrainingPage';
import TrainingTaskPage from './pages/TrainingTaskPage';
import TusurCallbackPage from './pages/TusurCallbackPage';
import WelcomePage from './pages/WelcomePage';

function Protected({
  children,
  teacherOnly = false,
}: {
  children: ReactNode;
  teacherOnly?: boolean;
}) {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  if (loading) return <div className="screen-center">{t('common.loading')}</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (teacherOnly && user.role !== 'teacher') return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <GlobalProgressBar />
        <AchievementSystem />
        <Routes>
          <Route path="/login" element={<PageTransition><LoginPage /></PageTransition>} />
          <Route path="/register" element={<PageTransition><RegisterPage /></PageTransition>} />
          <Route path="/auth/tusur/callback" element={<TusurCallbackPage />} />
          <Route element={<Layout />}>
            <Route path="/" element={<Protected><PageTransition><WelcomePage /></PageTransition></Protected>} />
            <Route path="/assignment" element={<Protected><PageTransition><AssignmentPage /></PageTransition></Protected>} />
            <Route path="/training" element={<Protected><PageTransition><TrainingPage /></PageTransition></Protected>} />
            <Route path="/training/tasks/:taskId" element={<Protected><PageTransition><TrainingTaskPage /></PageTransition></Protected>} />
            <Route path="/tasks/:taskId" element={<Protected><PageTransition><TaskPage /></PageTransition></Protected>} />
            <Route path="/my-result" element={<Protected><PageTransition><MyResultPage /></PageTransition></Protected>} />
            <Route path="/about" element={<Protected><PageTransition><AboutPage /></PageTransition></Protected>} />
            <Route path="/admin" element={<Protected teacherOnly><PageTransition><AdminDashboard /></PageTransition></Protected>} />
          </Route>
        </Routes>
      </LanguageProvider>
    </ThemeProvider>
  );
}

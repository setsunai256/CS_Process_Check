import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

interface PageTransitionProps {
  children: React.ReactNode;
}

export default function PageTransition({ children }: PageTransitionProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setIsExiting(true);
    setIsVisible(false);

    const timeout = setTimeout(() => {
      setIsExiting(false);
      setIsVisible(true);
    }, 300);

    return () => clearTimeout(timeout);
  }, [location.pathname]);

  return (
    <div
      className={`page-transition ${isVisible ? 'visible' : ''} ${isExiting ? 'exiting' : ''}`}
    >
      {children}
    </div>
  );
}

import React from 'react';
import { createRoot } from 'react-dom/client';
import AdminApp from './AdminApp.tsx';
import { ThemeProvider } from './contexts/ThemeContext';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AdminErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Unhandled Admin application error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#171A20] p-6">
          <div className="max-w-md w-full rounded-[12px] border border-[#E2E8F0] bg-white p-6 text-center space-y-4 shadow-sm">
            <h1 className="text-[18px] font-semibold text-[#0F2A5E]">
              เกิดข้อผิดพลาดระหว่างโหลดระบบ Admin
            </h1>
            <p className="text-[15px] text-[#475569] leading-relaxed">
              ระบบไม่สามารถแสดงผลหน้าจัดการได้ชั่วคราว กรุณากดโหลดหน้าเว็บใหม่อีกครั้ง
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary px-6"
            >
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Register Admin-only Service Worker scoped cleanly to the Admin app path (./ or /admin/)
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .catch((err) => {
        console.warn('Admin Service Worker registration skipped:', err);
      });
  });
}

createRoot(document.getElementById('root')!).render(
  <AdminErrorBoundary>
    <ThemeProvider>
      <AdminApp />
    </ThemeProvider>
  </AdminErrorBoundary>
);

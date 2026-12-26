import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ThemeProvider } from './contexts/ThemeContext';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Unhandled application error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--surface-bg)] text-[var(--text-body)] p-6">
          <div className="max-w-md w-full rounded-[12px] border border-[var(--border-default)] bg-[var(--surface-bg)] p-6 text-center space-y-4">
            <h1 className="text-[18px] font-medium text-[var(--text-heading)]">
              เกิดข้อผิดพลาดระหว่างโหลดหน้าเว็บ
            </h1>
            <p className="text-[15px] text-[var(--text-secondary)] leading-relaxed">
              ระบบไม่สามารถแสดงผลหน้าเว็บได้ชั่วคราว กรุณากดโหลดหน้าเว็บใหม่อีกครั้ง
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary px-6"
            >
              โหลดหน้าเว็บใหม่
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </AppErrorBoundary>
);

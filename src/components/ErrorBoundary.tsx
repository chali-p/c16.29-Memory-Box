import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'เกิดข้อผิดพลาด' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF6F0] px-6 text-center text-[#2A2421]">
          <div className="max-w-md space-y-4">
            <h1 className="font-display text-2xl font-semibold">เกิดข้อผิดพลาดชั่วคราว</h1>
            <p className="text-sm text-[#6E645C] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="inline-flex items-center justify-center rounded-xl bg-[#1C3D2E] px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 transition-opacity"
            >
              กลับหน้าหลัก
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

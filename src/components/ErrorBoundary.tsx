import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected application error',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Bu Store ErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#121519] flex items-center justify-center p-6 border-x-4 border-[#1877F2]">
          <div className="max-w-lg w-full bg-white dark:bg-[#1E242B] border-2 border-[#1877F2]/50 rounded-3xl p-8 shadow-sm text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1E242B] dark:text-slate-100">
                เกิดข้อผิดพลาดในการเชื่อมต่อระบบ (System Recovery)
              </h1>
              <p className="text-sm text-[#475569] dark:text-slate-300 mt-2 leading-relaxed">
                ระบบพบข้อมูลที่ไม่ตรงกับเงื่อนไขความปลอดภัยหรือสิทธิ์การเข้าถึง กรุณารีโหลดหน้าเว็บเพื่อลองใหม่อีกครั้ง
              </p>
            </div>
            <div className="p-3 bg-[#F4F6F9] dark:bg-[#181C22] border border-[#E2E8F0] dark:border-slate-700/80 rounded-xl text-left text-xs font-mono text-[#475569] dark:text-slate-300 max-h-32 overflow-y-auto break-all">
              {this.state.errorMessage}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#136F9D] hover:bg-[#0E567A] dark:bg-[#1E82B3] dark:hover:bg-[#136F9D] text-white text-sm font-semibold rounded-xl transition-colors"
            >
              <RotateCw className="w-4 h-4" />
              <span>โหลดหน้าใหม่ (Reload Bu Store)</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

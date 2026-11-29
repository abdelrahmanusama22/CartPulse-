import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('VAYRO UI ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#F5F3EE] text-[#141414] flex items-center justify-center px-6">
        <div className="max-w-md w-full border border-[#E2DFD8] bg-[#FAF8F4] p-8 sm:p-10">
          <div className="inline-flex items-start font-bold text-[20px] tracking-[-0.04em] leading-none text-[#141414] mb-8">
            <span>VAYRO</span>
            <span className="text-[9px] font-medium ml-0.5 mt-0.5 leading-none">&reg;</span>
          </div>

          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2">
            Application error
          </p>
          <h1 className="text-[28px] font-semibold tracking-[-0.03em] leading-[1.1] text-[#141414]">
            Something went wrong.
          </h1>
          <p className="mt-3 text-[13px] leading-[1.65] text-[#73706A]">
            {this.state.errorMessage}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 h-11 px-5 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] text-[12px] font-medium transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>Reload page</span>
            </button>

            <a
              href="/"
              className="inline-flex items-center h-11 px-5 border border-[#D8D4CC] hover:border-[#141414] text-[#141414] text-[12px] font-medium transition-colors"
            >
              Return home
            </a>
          </div>
        </div>
      </div>
    );
  }
}

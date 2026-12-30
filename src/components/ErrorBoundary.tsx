import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan tak terduga.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-[#C8DDF0] p-6 text-[#162230]">
          <div className="max-w-md rounded-2xl bg-[#192432] p-6 text-center text-[#F5EFE4] border border-white/15 shadow-2xl">
            <h2 className="font-display text-2xl font-extrabold">Terjadi Gangguan</h2>
            <p className="mt-2 text-sm text-[#B8CCE0]">
              Aplikasi mengalami error saat memuat data. Muat ulang halaman untuk melanjutkan bermain.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-[#D95F2B] px-6 py-2.5 font-display text-sm font-bold text-[#FBF7F0] hover:bg-[#C65222]"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

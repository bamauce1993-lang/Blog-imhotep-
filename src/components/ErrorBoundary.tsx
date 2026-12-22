import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF7F0] text-[#1C241E] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-[#E8DCC4] bg-[#F2EBD9]/50 p-8 space-y-4">
            <h1 className="font-serif text-3xl text-[#1F3D2B]">
              Une interruption est survenue
            </h1>
            <p className="text-[14px] text-[#4A544C] leading-relaxed">
              Rechargez la page pour reprendre votre lecture. Si le problème persiste, vérifiez
              votre connexion ou les autorisations d’accès.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#1F3D2B] text-[#FAF7F0] text-[13px] font-medium hover:bg-[#152A1D] transition-colors cursor-pointer"
            >
              Recharger la page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

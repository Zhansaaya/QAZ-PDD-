import { Component, type ReactNode } from 'react';

/** Ошибка на одной странице не роняет всё приложение */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    console.error('[QAZ PDD]', error);
  }
  render() {
    if (this.state.error) {
      const kz = document.documentElement.lang === 'kk';
      return (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-900" role="alert" data-testid="page-error">
          <p className="font-semibold">{kz ? 'Бетті көрсету кезінде қате шықты.' : 'При отображении страницы произошла ошибка.'}</p>
          <p className="mt-1 text-sm opacity-80">{this.state.error.message}</p>
          <a href="#/" className="mt-4 inline-block font-semibold underline">
            {kz ? 'Басты бетке' : 'На главную'}
          </a>
        </div>
      );
    }
    return this.props.children;
  }
}

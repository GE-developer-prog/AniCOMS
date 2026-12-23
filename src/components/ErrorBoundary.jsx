import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto grid min-h-[70dvh] w-full max-w-2xl place-items-center px-4 pt-28 text-center">
        <div>
          <img src="/images/illustrations/api-error.svg" alt="" className="mx-auto h-28 w-auto" />
          <h1 className="mt-5 font-display text-2xl font-black">Something hiccuped</h1>
          <p className="mt-2 text-sm text-muted">
            AniCOMS hit an unexpected error on this page. Reloading usually fixes it.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-brand-gradient btn-shine mt-6 rounded-full px-6 py-3 text-sm font-bold text-white shadow-glow-blue"
          >
            Reload AniCOMS
          </button>
        </div>
      </main>
    );
  }
}

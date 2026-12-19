import { Component, type ReactNode } from 'react';

const RELOAD_KEY = 'cortex-chunk-reload';

/** True for the error a browser throws when a lazily loaded page file can't be fetched
 * (offline, or the site was redeployed while this tab was open). */
export function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(msg);
}

/** Reload the page once to pick up the current build; don't loop if that fails too. */
export function reloadOnceForChunkError(): boolean {
  if (sessionStorage.getItem(RELOAD_KEY)) return false;
  sessionStorage.setItem(RELOAD_KEY, '1');
  window.location.reload();
  return true;
}

/** Clear the reload guard once the app has rendered successfully. */
export function clearChunkReloadGuard() {
  sessionStorage.removeItem(RELOAD_KEY);
}

type Props = { children: ReactNode; resetKey?: string };
type State = { error: unknown };

/**
 * Keeps one broken page from blanking the whole app. Your data is in IndexedDB and is
 * not affected; the fallback offers a reload or a way back to the Overview.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error };
  }

  componentDidCatch(error: unknown) {
    if (isChunkLoadError(error)) reloadOnceForChunkError();
  }

  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    const chunk = isChunkLoadError(this.state.error);
    return (
      <div className="p-8 max-w-lg">
        <h2 className="text-base font-semibold">{chunk ? 'This page could not be loaded' : 'Something went wrong on this page'}</h2>
        <p className="text-sm text-muted mt-2 leading-relaxed">
          {chunk
            ? 'The connection dropped or the app was updated while this tab was open. Reloading fixes it.'
            : 'The rest of the app still works. Your saved data is stored in this browser and has not been changed.'}
        </p>
        <div className="flex gap-2 mt-4">
          <button className="btn-primary btn-sm" onClick={() => window.location.reload()}>
            Reload
          </button>
          <a className="btn-ghost btn-sm" href="#/overview" onClick={() => this.setState({ error: null })}>
            Go to Overview
          </a>
        </div>
      </div>
    );
  }
}

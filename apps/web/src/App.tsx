import { DSTREAM_PHASE, DSTREAM_VERSION } from '@dstream/shared';

export default function App() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6">
      <div className="max-w-xl w-full bg-slate-900/80 border border-slate-800 rounded-2xl p-8 shadow-2xl backdrop-blur-md">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <svg
              className="w-6 h-6 fill-current"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">DStream</h1>
            <p className="text-xs font-mono text-blue-400">v{DSTREAM_VERSION}</p>
          </div>
        </div>

        <div className="space-y-4 border-t border-slate-800 pt-6">
          <div className="flex items-center justify-between py-2 border-b border-slate-800/50">
            <span className="text-sm text-slate-400">Status</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              {DSTREAM_PHASE}
            </span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-slate-800/50">
            <span className="text-sm text-slate-400">Architecture</span>
            <span className="text-sm font-medium text-slate-200">
              Local-First Monorepo (npm workspaces)
            </span>
          </div>

          <div className="flex items-center justify-between py-2">
            <span className="text-sm text-slate-400">Target Server OS</span>
            <span className="text-sm font-medium text-slate-200">Windows 11 (LAN Only)</span>
          </div>
        </div>

        <div className="mt-8 p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs text-slate-400 leading-relaxed">
          Phase 0.1 Repository and Project Foundation initialized. Application features (media
          scanning, streaming, player logic) will be added incrementally in upcoming phases.
        </div>
      </div>
    </main>
  );
}

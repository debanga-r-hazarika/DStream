import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MediaItem } from '@dstream/shared';
import { fetchHealth, fetchMedia } from '../api/client';
import MediaCard from '../components/MediaCard';

export default function Home() {
  const navigate = useNavigate();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [serverOnline, setServerOnline] = useState<boolean | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);

    try {
      const health = await fetchHealth();
      setServerOnline(health.status === 'ok');
    } catch {
      setServerOnline(false);
    }

    try {
      const mediaData = await fetchMedia();
      setItems(mediaData.items);
    } catch (err) {
      setError((err as Error).message || 'Unable to load your library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleSelectMedia = (id: string) => {
    navigate(`/watch/${encodeURIComponent(id)}`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md px-4 py-4 sm:px-8">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
              <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">DStream</h1>
              <p className="text-xs text-slate-400">Personal Media Server</p>
            </div>
          </div>

          {/* Server Status Badge */}
          <div className="flex items-center space-x-2">
            {serverOnline === true && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400 border border-emerald-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Server Online
              </span>
            )}
            {serverOnline === false && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-400 border border-rose-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400"></span>
                Server Offline
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl w-full flex-1 px-4 py-8 sm:px-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-200">
            Media Library {!loading && !error && `(${items.length})`}
          </h2>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-800 border-t-blue-500 mb-4"></div>
            <p className="text-slate-400 text-sm font-medium">Loading your library...</p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="mx-auto max-w-md rounded-2xl border border-rose-900/50 bg-rose-950/20 p-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <h3 className="text-base font-semibold text-rose-200">Unable to load your library</h3>
            <p className="mt-1 text-xs text-rose-300/80">{error}</p>
            <button
              onClick={() => void loadData()}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty Library State */}
        {!loading && !error && items.length === 0 && (
          <div className="mx-auto max-w-md rounded-2xl border border-slate-800/80 bg-slate-900/40 p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800 text-slate-400">
              <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-slate-200">No videos found</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Add compatible video files (<code className="text-blue-400 font-mono">.mp4</code>,{' '}
              <code className="text-blue-400 font-mono">.mkv</code>,{' '}
              <code className="text-blue-400 font-mono">.webm</code>) to your server media folder:
            </p>
            <div className="mt-3 rounded-lg bg-slate-950 px-3 py-2 text-xs font-mono text-slate-300 border border-slate-800 select-all">
              D:\DStream\Media
            </div>
          </div>
        )}

        {/* Grid of Media Cards */}
        {!loading && !error && items.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => (
              <MediaCard key={item.id} item={item} onSelect={handleSelectMedia} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

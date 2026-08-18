import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MediaItem } from '@dstream/shared';
import { fetchMediaById, formatBytes, getStreamUrl } from '../api/client';

export default function Watch() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [item, setItem] = useState<MediaItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setError('Invalid media ID');
      setLoading(false);
      return;
    }

    const loadMediaItem = async () => {
      setLoading(true);
      setError(null);
      try {
        const found = await fetchMediaById(id);
        if (found) {
          setItem(found);
        } else {
          setError('Media item not found');
        }
      } catch (err) {
        setError((err as Error).message || 'Unable to load media details');
      } finally {
        setLoading(false);
      }
    };

    void loadMediaItem();
  }, [id]);

  const handleVideoError = () => {
    setPlaybackError(
      'This video format may not be supported by this browser. Direct play streaming serves original media files.',
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header with Back Navigation */}
      <header className="sticky top-0 z-10 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md px-4 py-4 sm:px-8">
        <div className="mx-auto max-w-6xl flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to Library
          </button>

          <span className="text-xs font-mono text-slate-400">Direct Play</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl w-full flex-1 px-4 py-6 sm:px-8 flex flex-col justify-center">
        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-800 border-t-blue-500 mb-4"></div>
            <p className="text-slate-400 text-sm font-medium">Loading video...</p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="mx-auto max-w-md rounded-2xl border border-rose-900/50 bg-rose-950/20 p-6 text-center">
            <h3 className="text-base font-semibold text-rose-200">Unable to play video</h3>
            <p className="mt-1 text-xs text-rose-300/80">{error}</p>
            <button
              onClick={() => navigate('/')}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors"
            >
              Return to Library
            </button>
          </div>
        )}

        {/* Video Player */}
        {!loading && !error && id && (
          <div className="space-y-6">
            {/* Player Container */}
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black border border-slate-800 shadow-2xl">
              <video
                controls
                autoPlay
                playsInline
                onError={handleVideoError}
                src={getStreamUrl(id)}
                className="h-full w-full object-contain"
              >
                Your browser does not support HTML5 video playback.
              </video>
            </div>

            {/* Playback Warning / Error Banner */}
            {playbackError && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-300 text-xs flex items-center gap-3">
                <svg
                  className="w-5 h-5 text-amber-400 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
                <span>{playbackError}</span>
              </div>
            )}

            {/* Metadata Footer */}
            {item && (
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-white break-all">{item.name}</h2>
                    <p className="mt-1 text-xs text-slate-400 font-mono break-all">
                      {item.relativePath}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-mono font-medium text-slate-300 border border-slate-700">
                      {item.extension.toUpperCase()}
                    </span>
                    <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-mono font-medium text-slate-300 border border-slate-700">
                      {formatBytes(item.size)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

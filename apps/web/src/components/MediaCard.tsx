import { MediaItem } from '@dstream/shared';
import { formatBytes } from '../api/client';

interface MediaCardProps {
  item: MediaItem;
  onSelect: (id: string) => void;
}

export default function MediaCard({ item, onSelect }: MediaCardProps) {
  const handleClick = () => {
    onSelect(item.id);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(item.id);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className="group relative flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-left transition-all duration-200 hover:border-blue-500/50 hover:bg-slate-800/80 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
            <svg
              className="h-5 w-5 fill-current"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <span className="inline-flex items-center rounded-md bg-slate-800 px-2 py-1 text-xs font-mono font-medium text-slate-300 border border-slate-700">
            {item.extension.toUpperCase()}
          </span>
        </div>

        <h3 className="font-semibold text-slate-100 text-base leading-snug line-clamp-2 break-all group-hover:text-blue-400 transition-colors">
          {item.name}
        </h3>

        {item.relativePath !== item.name && (
          <p className="mt-1 text-xs text-slate-400 truncate font-mono">{item.relativePath}</p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
        <span>{formatBytes(item.size)}</span>
        <span className="font-medium text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
          Play
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
          </svg>
        </span>
      </div>
    </div>
  );
}

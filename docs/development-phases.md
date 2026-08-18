# DStream Development Roadmap & Phases

This document outlines the multi-phase incremental development strategy for **DStream**. Each phase builds strictly upon previous phases without premature implementation.

---

## Phase 0: Foundation

- **Phase 0.1**: Repository & Workspace Setup (npm workspaces, TypeScript, Vite, React, Tailwind CSS, ESLint, Prettier, Git initialization, Documentation).
- **Phase 0.2**: Server & Client skeleton verification and environment sanity checks.

## Phase 1: Local Video Server

- Basic HTTP server setup bound to LAN interfaces.
- Simple local media directory scanning (`D:\DStream\Media`).
- Direct HTTP byte-range video streaming (MP4/WebM).
- Basic API endpoint for listing available video files without exposing raw system paths.

## Phase 2: Media Library

- Structured file discovery and basic metadata parsing (filename, size, duration, format).
- In-memory library index.
- Clean API endpoints for library listing and details.

## Phase 3: Plex-Style UI

- Responsive, rich media catalog web interface.
- Grid & list view layouts for media items.
- Integrated web video player with play, pause, seek, volume, and fullscreen capabilities.

## Phase 4: Automatic Library Management

- File system watcher (`chokidar` or Node `fs.watch`) for real-time media folder updates.
- Automatic addition, updating, and removal of library entries on file changes.

## Phase 5: Metadata & Posters

- Local NFO/poster file parsing and optional metadata enrichment.
- Movie titles, descriptions, year, and thumbnail display.

## Phase 6: TV Shows & Episodes

- Hierarchical grouping for TV Series -> Season -> Episode.
- Season navigation and episode list view in web UI.

## Phase 7: Watch State

- Local watch progress tracking (resume playback position).
- Mark as watched / unwatched status.

## Phase 8: Subtitles & Audio

- Embedded and external subtitle track parsing (SRT, VTT).
- Audio track selection for supported multi-audio containers.

## Phase 9: Transcoding

- FFmpeg integration for on-the-fly video/audio transcoding.
- Adaptive streaming for non-web-native codecs (MKV, AVI, AC3).

## Phase 10: Multi-Device & Multi-User

- Multiple client session tracking across local network devices.
- User profile selection and individualized watch history.

## Phase 11: Windows Desktop Application

- System tray background service wrapper for Windows 11 host.
- Auto-start on Windows boot option and local network status monitor.

## Phase 12: Advanced Features

- Hardware-accelerated decoding/encoding configuration.
- Advanced streaming analytics and bandwidth management.

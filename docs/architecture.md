# DStream High-Level Architecture Specification

> **Phase**: Phase 0.1 Foundation Specification  
> **Target OS**: Windows 11 Host  
> **Network Scope**: Local Area Network (LAN Only)

---

## 1. System Overview

DStream is designed as a lightweight, local-first media streaming server hosted on a Windows 11 machine. Client devices (smartphones, tablets, laptops, PCs, smart TVs) connect over the local network via standard HTTP using any modern web browser.

```mermaid
graph TD
    subgraph Windows 11 Server Host
        FS["Media Storage<br/>(D:\DStream\Media)"]
        SRV["apps/server<br/>(Node.js / TypeScript)"]
        FS <--> SRV
    end

    subgraph Shared Package
        SHARED["packages/shared<br/>(TypeScript Contracts & Types)"]
    end

    subgraph LAN Client Devices
        WEB["apps/web<br/>(React + Vite + Tailwind)"]
    end

    SRV <--"HTTP API & Range Streaming"--> WEB
    SHARED .-> SRV
    SHARED .-> WEB
```

---

## 2. Component Boundaries & Responsibilities

### 2.1 Backend Server (`apps/server`)

- **HTTP Server**: Host REST API endpoints for client communications.
- **LAN Networking**: Bind to local IP interfaces (`0.0.0.0`) for LAN access.
- **Media Scanner**: Traverse and watch `D:\DStream\Media` for supported video files without exposing arbitrary system file paths.
- **Media Streaming**: Serve video content using HTTP 206 Partial Content (Byte Range requests) for fast scrubbing and playback.
- **Security Scoping**: Validate all path requests to prevent directory traversal attacks outside the configured media root.

### 2.2 Frontend Web App (`apps/web`)

- **UI Framework**: React with TypeScript, Vite, and Tailwind CSS.
- **Media Library View**: Display local media catalogs with responsive, touch-friendly layouts.
- **Playback Engine**: HTML5 native video player for direct browser-supported playback.
- **Server Connection**: Communicate with server via standard relative or LAN IP API calls.

### 2.3 Shared Package (`packages/shared`)

- **Type Safety**: Maintain single source of truth for API request/response types, media item interfaces, and system constants.
- **Zero Runtime Overhead**: Pure TypeScript declarations and lightweight constants shared between server and web build targets.

---

## 4. Phase 1.1 Local Server Foundation

- **Framework**: Fastify 5 with TypeScript ESM architecture.
- **LAN Binding**: Listens on `0.0.0.0` (configurable via `HOST`) to allow access from local area network devices.
- **Port**: Default `8080` (configurable via `PORT`).
- **Dynamic LAN Discovery**: Automatic filtering of loopback (`127.0.0.1`), IPv6, link-local (`169.254.x.x`), and virtual interface adapters (`vEthernet`, `WSL`, `VirtualBox`, `VMware`, `Docker`) to report the usable physical IPv4 address.
- **Health Endpoint**: `GET /api/health` returns status, service name, version, and server timestamp.
- **Media Root Boundary**: `D:\DStream\Media` configured as server boundary (`MEDIA_ROOT`). No arbitrary filesystem exposure allowed.
- **Error Handling**: Centralized Fastify error and 404 handlers hide internal stack traces and raw system paths from clients.

---

## 5. Phase 1.2 Media Scanner Architecture

- **Scanner Responsibilities**: Reusable `MediaScannerService` performing recursive directory traversal within `MEDIA_ROOT`, discovering supported video files, extracting filesystem metadata (`size`, `modifiedAt`), generating deterministic IDs, and producing sanitized `MediaItem` DTOs.
- **Supported Video Extensions**: `.mp4`, `.mkv`, `.avi`, `.webm`, `.mov`, `.ts` (case-insensitive matching). All non-video files (`.zip`, `.rar`, `.jpg`, `.png`, `.txt`, `.exe`, `.pdf`) are ignored.
- **Deterministic Media ID Strategy**: SHA-256 hash of the normalized relative file path (lowercased with forward slashes `/`). Provides safe, unique, URL-friendly 32-character hex IDs that remain stable across rescans without exposing absolute server filesystem paths.
- **Path Security Model**: All path resolutions are validated using `isPathWithinBoundary(targetPath, rootPath)` and `isSymlinkSafe()`. Prevents directory traversal (`..`, `%2e%2e`) and skips symlinks or junctions that resolve outside `MEDIA_ROOT`.
- **API Boundary**: `GET /api/media` returns `{ items: MediaItem[], count: number }`. Absolute server paths are strictly excluded from client DTOs. Empty media directories return HTTP 200 `{ items: [], count: 0 }`. Inaccessible or missing media roots return a safe HTTP 500 error payload without exposing server directory internals.

---

## 6. Phase 1.3 Video Streaming Engine Architecture

- **Streaming Architecture**: Direct Play byte-range HTTP streaming engine (`apps/server/src/routes/stream.ts` & `apps/server/src/services/streaming.ts`). Streams video chunks on demand using Node `fs.createReadStream()` without loading full files into RAM memory.
- **Media ID Resolution**: `GET` / `HEAD /api/media/:id/stream` accepts only opaque, deterministic media IDs. Resolves `:id` -> scanned relative path -> `MEDIA_ROOT` -> validated absolute file path. Untrusted request path inputs are never passed directly to filesystem calls.
- **HTTP Range Request Behavior**:
  - **No Range Header**: Returns `200 OK`, `Accept-Ranges: bytes`, `Content-Length`, `Content-Type`, and streams complete file.
  - **Valid Single Range** (`bytes=0-999`, `bytes=1000-`, `bytes=-500`): Returns `206 Partial Content`, `Accept-Ranges: bytes`, `Content-Range: bytes START-END/TOTAL`, `Content-Length: CHUNK_SIZE`, and streams requested byte range.
  - **Unsatisfiable Range** (offsets exceeding file size): Returns `416 Range Not Satisfiable` with `Content-Range: bytes */TOTAL`.
  - **Invalid Range Syntax / Multiple Ranges**: Returns `400 Bad Request`.
- **MIME Type Mapping**:
  - `.mp4` -> `video/mp4`
  - `.webm` -> `video/webm`
  - `.mov` -> `video/quicktime`
  - `.mkv` -> `video/x-matroska`
  - `.avi` -> `video/x-msvideo`
  - `.ts` -> `video/mp2t`
- **Path Security Boundary**: Pre-stream path normalization, boundary validation (`isPathWithinBoundary`), symlink target safety verification (`isSymlinkSafe`), and file type assertion prevent path traversal or arbitrary filesystem reads outside `MEDIA_ROOT`.
- **Direct-Play Design & Transcoding Exclusion**: Phase 1.3 prioritizes zero-transcoding Direct Play to minimize server CPU overhead on the Windows host. FFmpeg and on-the-fly transcoding are intentionally excluded to keep server architecture simple, lightweight, and maintainable.

---

## 7. Phase 1.4 Web Client Architecture

- **Development vs Production Workflow**:
  - **Development Mode**: Frontend developers run the Vite development server via `npm run dev --workspace=@dstream/web` (`http://localhost:3000`), which proxies `/api/*` requests to the Fastify server running on `:8080`.
  - **Production Integrated Mode**: Fastify on port `8080` serves static frontend assets from `apps/web/dist` directly. Run `npm run build` followed by `node apps/server/dist/index.js`. The complete single-port application is accessible at `http://127.0.0.1:8080/` or `http://<LAN-IP>:8080/`. No Nginx, Docker, or second web server processes are required.
- **Production Serving Model**: Fastify serves `@fastify/static` assets built in `apps/web/dist`. `apps/web/dist` directory existence is guaranteed at startup so `@fastify/static` registers deterministically without startup race conditions.
- **Dynamic SPA Routing & Fallback**: Client-side routing is powered by `react-router-dom` (`/` for library grid, `/watch/:id` for player). Non-API GET requests dynamically evaluate `apps/web/dist/index.html` existence at request time inside `setNotFoundHandler`. If `index.html` exists, it is served (HTTP 200). If `index.html` is absent, a clean HTTP 503 JSON message is returned. `/api/*` REST endpoints maintain strict handler precedence.
- **API Boundary & Security**: Frontend communicates exclusively via typed API client (`apps/web/src/api/client.ts`) using relative `/api/*` paths and opaque media IDs. Server filesystem paths are strictly excluded from UI DTOs and client components.
- **Video Player Integration**: HTML5 native `<video src="/api/media/:id/stream" controls>` with native browser controls. Direct Play format mismatch displays user-facing guidance (`"This video format may not be supported by this browser."`).
- **LAN Access Model**: Accessible from desktop, tablet, and mobile browsers across the local network via `http://<LAN-IP>:8080/`. Fully responsive, touch-friendly, and operates 100% offline without Internet access.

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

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

## 3. Core Architectural Rules

1. **Path Safety**: The API must never accept or return raw absolute system paths (e.g., `D:\DStream\Media\Movies\file.mp4`). Opaque IDs or relative virtual paths must be used.
2. **Local-First / Internet Independence**: The application must startup and operate cleanly without an active internet connection.
3. **No Database in Phase 1**: Early phases rely on in-memory media metadata scanned on startup or refreshed on demand.
4. **No Transcoding in Phase 1**: Direct streaming of web-compatible formats (MP4/H.264/AAC, WebM) is utilized initially.

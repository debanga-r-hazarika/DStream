# DStream

DStream is a personal, local-first media streaming application designed to run as a personal media server on a Windows 11 host. It allows phones, tablets, PCs, laptops, and smart TVs on the local network (LAN) to stream local media directly through any modern web browser.

> **Explicit Phase Statement**: Phase 0.1 contains project foundation and setup ONLY. No application functionality (media scanning, video streaming, database, authentication, transcoding, or player UI) is implemented in Phase 0.1.

---

## 1. Project Principles

1. **Build Incrementally**: Deliver fully tested, working increments phase by phase.
2. **No Unrequested Future Features**: Do not implement future phases unless explicitly instructed.
3. **Avoid Over-Engineering**: Prefer simple, explicit, maintainable code over complex abstractions.
4. **Separation of Concerns**: Keep server, web interface, scanning, and streaming logic cleanly isolated.
5. **TypeScript First**: Use strict TypeScript across backend, frontend, and shared packages.
6. **Privacy & Security**: Never expose arbitrary filesystem paths through the API.
7. **Local-First & Offline Resilience**: No cloud dependencies or internet access required for core LAN operation.
8. **No Premature Complexity**: No database, authentication, or remote streaming during early phases.
9. **Architectural Documentation**: Document all significant architectural decisions before implementation.
10. **Windows Compatibility**: Windows 11 environment is a first-class requirement.

---

## 2. Directory Structure

```
D:\DStream
├── apps
│   ├── server        # Node.js backend HTTP server, scanning, and streaming engine shell
│   └── web           # React + Vite + Tailwind CSS frontend interface shell
├── packages
│   └── shared        # Shared TypeScript types, interfaces, and constants
├── docs              # Architectural documentation and phase roadmap
│   ├── architecture.md
│   └── development-phases.md
├── scripts           # Workspace utility scripts
├── Media             # Local media directory (D:\DStream\Media) - ignored by Git
├── .gitignore        # Git ignore specification
├── package.json      # Root npm workspace manifest
├── tsconfig.base.json # Shared strict TypeScript base configuration
├── eslint.config.js  # Flat ESLint configuration
├── .prettierrc       # Prettier formatting configuration
└── README.md         # Project documentation
```

---

## 3. Planned Architecture

The repository is structured as an **npm workspace monorepo**:

- **`apps/server`**:
  - HTTP API endpoint handling
  - LAN network interface bindings
  - Media directory scanning & watching
  - Video streaming (HTTP range requests)
  - Future transcoding and background job pipelines
- **`apps/web`**:
  - React single-page application built with Vite and Tailwind CSS
  - Media library browsing & playback UI
  - Web video player integration
  - Server monitoring & management interface
- **`packages/shared`**:
  - Shared TypeScript data contracts & DTOs
  - System constants and versioning definitions

---

## 4. Development Commands

Execute all commands from the root repository directory (`D:\DStream`):

| Command                | Action                                                                     |
| :--------------------- | :------------------------------------------------------------------------- |
| `npm run dev`          | Runs development servers across all workspaces concurrently                |
| `npm run build`        | Compiles TypeScript and builds production bundles for all apps/packages    |
| `npm run typecheck`    | Executes TypeScript type validation across all workspaces (`tsc --noEmit`) |
| `npm run lint`         | Runs ESLint analysis across the repository                                 |
| `npm run format`       | Formats all codebase files using Prettier                                  |
| `npm run format:check` | Verifies code formatting compliance                                        |

---

## 5. Current Project Status

- **Current Phase**: `Phase 0.1 - Foundation`
- **Node.js Target**: `v25.2.1` (Compatible with Node 22/24 LTS)
- **Package Manager**: `npm` workspaces
- **Git Repository**: Initialized with clean working tree

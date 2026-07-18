# Padivu

Local browser session recording — Chrome Extension + Next.js web app monorepo. Recordings are stored entirely on-device using IndexedDB. No backend, no authentication.

## Architecture

```mermaid
flowchart TB
  subgraph Extension["Chrome Extension (MV3)"]
    Popup["Popup UI"]
    SW["Service Worker"]
    Offscreen["Offscreen Document"]
    CS["Content Script"]
    Popup --> SW
    SW --> Offscreen
    SW --> CS
  end

  subgraph Web["Next.js Web App"]
    Import["/recordings/import"]
    Library["/recordings"]
    Player["Video Player"]
    IDB[(IndexedDB)]
    Import --> IDB
    Library --> IDB
    Player --> IDB
  end

  subgraph Shared["@padivu/shared"]
    Types["Types & interfaces"]
    Utils["Utils & constants"]
  end

  Offscreen -->|"MediaRecorder chunks"| SW
  SW -->|"Port: chunked transfer"| CS
  CS -->|"postMessage: PADIVU_IMPORT"| Import
  Extension --> Shared
  Web --> Shared
```

**Data flow:** The extension captures screen/tab/window media in an offscreen document, records via `MediaRecorder`, and streams chunks through the service worker to a content script on the import page. The web app reassembles the blob, previews it, and saves to IndexedDB.

## Folder Structure

```
padivu/
├── apps/
│   ├── extension/              # Chrome Extension (Manifest V3)
│   │   ├── src/
│   │   │   ├── background/       # Service worker, state machine
│   │   │   ├── content/          # Transfer reassembly, PADIVU_IMPORT bridge
│   │   │   ├── offscreen/        # Capture + MediaRecorder engine
│   │   │   ├── popup/            # Recording controls UI
│   │   │   ├── options/          # Extension settings page
│   │   │   ├── services/         # capture, recorder, transfer, audio mixer
│   │   │   └── utils/            # Chunk splitting / reassembly helpers
│   │   └── dist/                 # Built extension (load unpacked from here)
│   └── web/                      # Next.js 15 App Router web app
│       └── src/
│           ├── app/              # Routes (/, /recordings, /import, /settings)
│           ├── components/       # Design system (atoms → organisms)
│           ├── contexts/         # Storage, settings, theme, toast providers
│           ├── hooks/            # Recording actions, object URL
│           └── storage/          # IndexedDB repository layer
├── packages/
│   └── shared/                   # Shared types, constants, utils, interfaces
├── package.json                  # Root workspace scripts
├── pnpm-workspace.yaml
├── turbo.json                    # Build pipeline orchestration
└── tsconfig.base.json            # Shared TypeScript config
```

## Prerequisites

- **Node.js** ≥ 20
- **pnpm** ≥ 10 (`corepack enable && corepack prepare pnpm@10.11.0 --activate`)
- **Google Chrome** 94+ (for extension APIs)

## Setup

```bash
git clone <repo-url> padivu
cd padivu
pnpm install
pnpm build --filter=@padivu/shared
```

## Development

```bash
# Start web app + extension watch build in parallel
pnpm dev

# Or run individually
pnpm dev:web          # Next.js at http://localhost:3000
pnpm dev:extension    # Vite watch → apps/extension/dist
```

After `pnpm dev:extension`, load the unpacked extension from `apps/extension/dist` (see below).

### Load unpacked extension in Chrome

1. Run `pnpm build --filter=@padivu/extension` (or `pnpm dev:extension` for watch mode)
2. Open `chrome://extensions`
3. Enable **Developer mode**
4. Click **Load unpacked** and select `apps/extension/dist`

### Extension pages

| Page    | Description                                      |
| ------- | ------------------------------------------------ |
| Popup   | Start/pause/stop recording, mic toggle, timer    |
| Options | Web app URL, bitrates, capture type, mic default |

## Web App Routes

| Route                | Description                            |
| -------------------- | -------------------------------------- |
| `/`                  | Landing page with feature highlights   |
| `/recordings`        | Recording library with storage warning |
| `/recordings/[id]`   | Playback, metadata, rename, delete     |
| `/recordings/import` | Extension transfer or WebM file upload |
| `/settings`          | Recording defaults, quality, theme     |

## End-to-end flow

1. Start the web app: `pnpm dev:web` → [http://localhost:3000](http://localhost:3000)
2. Build/load the extension from `apps/extension/dist`
3. Open [http://localhost:3000/recordings/import](http://localhost:3000/recordings/import)
4. Click the Padivu extension icon → **Start Recording**
5. Choose a screen/tab/window and confirm permissions
6. Click **Stop** in the popup when done
7. The extension transfers the recording to the import page (progress bar shown during transfer)
8. Preview the video, edit the title, click **Save to library**
9. Confirm the recording appears at `/recordings`
10. Open a recording → play, adjust speed/volume, download `.webm`

**Fallback:** If no Padivu tab is open, the extension downloads the `.webm` via Chrome's download manager. Upload it manually on the import page.

## Available Scripts

| Command              | Description                           |
| -------------------- | ------------------------------------- |
| `pnpm build`         | Build all packages via Turborepo      |
| `pnpm dev`           | Start web + extension dev in parallel |
| `pnpm dev:web`       | Start Next.js web app only            |
| `pnpm dev:extension` | Build extension in watch mode         |
| `pnpm typecheck`     | Type-check all packages               |
| `pnpm test`          | Run unit tests                        |
| `pnpm lint`          | Lint all packages                     |
| `pnpm format`        | Format code with Prettier             |

### Turborepo (local builds)

Monorepo scripts run Turbo with `VERCEL_CONFIG_DIR_PATH` set to `.config/vercel-cli` (an empty stub in the repo) so `pnpm build` and other Turbo tasks do not read the global Vercel CLI `auth.json`. Remote caching is disabled in `turbo.json`. To use Vercel Remote Cache, point `VERCEL_CONFIG_DIR_PATH` at your global Vercel CLI config directory and run `turbo login`.

## Packages

### `@padivu/shared`

Shared foundation used by both the extension and web app:

- **Types** — `Recording`, `RecordingMetadata`, `RecordingSettings`, `TransferMessage`, etc.
- **Constants** — Default recording profile (1920×1080, VP9/WebM, Opus), DB config, `ErrorMessages`
- **Utils** — `formatDuration`, `formatFileSize`, `formatDate`, `generateId`, `createDefaultTitle`, `detectCodecSupport`
- **Interfaces** — `IRecordingRepository` for IndexedDB abstraction

```typescript
import { formatDuration, DEFAULT_RECORDING_SETTINGS, ErrorMessages } from '@padivu/shared';
```

## Error handling

User-facing errors use centralized copy from `@padivu/shared` (`ErrorMessages`):

| Scenario          | Extension behavior              | Web behavior                  |
| ----------------- | ------------------------------- | ----------------------------- |
| Permission denied | Popup error state               | —                             |
| Mic unavailable   | Warning banner, continues       | —                             |
| Codec unsupported | VP8 fallback, then error        | —                             |
| Recording failure | Popup error state               | Toast on save failure         |
| Transfer failure  | Popup error + download fallback | Import progress + file picker |
| Storage quota     | —                               | Toast + warning banner        |

## Testing

```bash
pnpm test --filter=@padivu/shared
pnpm test --filter=@padivu/web
pnpm test --filter=@padivu/extension
```

Extension tests cover `audioMixerService`, `chunkUtils`, and `transferReassembly`.

## Vercel deployment

Set the **Root Directory** to `apps/web` in your Vercel project settings. The included `apps/web/vercel.json` configures install and build commands to run from the monorepo root:

```json
{
  "installCommand": "cd ../.. && pnpm install",
  "buildCommand": "cd ../.. && pnpm build --filter=@padivu/web"
}
```

The extension is **not** deployed to Vercel — distribute via Chrome Web Store or sideload.

## Limitations

- **Chrome only** — Manifest V3 APIs (`offscreen`, `chrome.downloads`) are required.
- **No cloud sync** — Recordings stay in the browser's IndexedDB on the machine where you save them.
- **WebM / VP9** — Codec support depends on the browser; VP8 is used as fallback when VP9 is unavailable.
- **Transfer requires a matching tab** — The extension looks for an open Padivu tab at the configured web app URL; otherwise it downloads the file.
- **Large recordings** — Very long sessions are chunked during transfer; extremely large files may be slow or hit browser memory limits.

## Future enhancements

- Firefox / Edge extension ports
- In-browser trimming and annotations
- Export to MP4 via WASM transcoding
- Optional encrypted cloud backup
- Recording folders and tags

## Development Phases

| Phase | Scope                                       | Status      |
| ----- | ------------------------------------------- | ----------- |
| 1     | Monorepo scaffold + shared package          | ✅ Complete |
| 2     | Next.js web app foundation + design system  | ✅ Complete |
| 3     | IndexedDB storage layer                     | ✅ Complete |
| 4     | Recording library UI + video player         | ✅ Complete |
| 5     | Chrome Extension + web app integration      | ✅ Complete |
| 6     | Error handling polish, tests, documentation | ✅ Complete |

## License

Private — all rights reserved.

# Padivu Chrome Extension

Manifest V3 extension for capturing browser sessions and transferring recordings to the Padivu web app.

## Build

```bash
# From repo root
pnpm build --filter=@padivu/extension

# Watch mode
pnpm dev:extension
```

Output: `apps/extension/dist/`

## Load in Chrome

1. Run the build command above.
2. Open `chrome://extensions`.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select `apps/extension/dist`.

After code changes, rebuild and click the refresh icon on the extension card in `chrome://extensions`.

## Pages

| Entry point    | File             | Purpose                                          |
| -------------- | ---------------- | ------------------------------------------------ |
| Popup          | `src/popup/`     | Start, pause, resume, stop; mic toggle; timer    |
| Options        | `src/options/`   | Web app URL, capture type, bitrates, default mic |
| Offscreen      | `src/offscreen/` | `MediaRecorder` capture via offscreen document   |
| Content script | `src/content/`   | Chunked transfer → `PADIVU_IMPORT` postMessage   |

## Transfer flow

1. Offscreen document records and sends chunks to the service worker.
2. Service worker reassembles the blob and calls `transferService`.
3. Content script receives chunks over a runtime port, reassembles, and posts `PADIVU_IMPORT` to the page.
4. If no Padivu tab is open, the recording is downloaded as a `.webm` file instead.

Configure the target web app URL in extension **Options** (default: `http://localhost:3000`).

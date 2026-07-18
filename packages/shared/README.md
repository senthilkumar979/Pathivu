# @padivu/shared

Shared types, constants, utilities, and interfaces for the Padivu monorepo.

## Usage

```typescript
import {
  formatDuration,
  formatFileSize,
  generateId,
  DEFAULT_RECORDING_SETTINGS,
  MessageAction,
  type Recording,
  type IRecordingRepository,
} from '@padivu/shared';
```

## Subpath Exports

| Path                        | Contents              |
| --------------------------- | --------------------- |
| `@padivu/shared`            | Full barrel export    |
| `@padivu/shared/types`      | Type definitions      |
| `@padivu/shared/constants`  | Constants and enums   |
| `@padivu/shared/utils`      | Utility functions     |
| `@padivu/shared/interfaces` | Repository interfaces |

## Scripts

```bash
pnpm build       # Compile TypeScript to dist/
pnpm test        # Run Vitest unit tests
pnpm typecheck   # Type-check without emitting
```

/** Port name for web app ↔ extension direct connection (externally_connectable). */
export const WEB_IMPORT_PORT_NAME = 'padivu-web-import';

export const ExtensionBridgeMessageType = {
  REQUEST_TRANSFER: 'REQUEST_TRANSFER',
  TRANSFER_METADATA: 'TRANSFER_METADATA',
  TRANSFER_CHUNK: 'TRANSFER_CHUNK',
  TRANSFER_PROGRESS: 'TRANSFER_PROGRESS',
  TRANSFER_COMPLETE: 'TRANSFER_COMPLETE',
  TRANSFER_ERROR: 'TRANSFER_ERROR',
  TRANSFER_ACK: 'TRANSFER_ACK',
  NO_PENDING_TRANSFER: 'NO_PENDING_TRANSFER',
} as const;

export type ExtensionBridgeMessageTypeValue =
  (typeof ExtensionBridgeMessageType)[keyof typeof ExtensionBridgeMessageType];

/** Injected into the import page by the extension before transfer. */
export const PADIVU_EXTENSION_ID_GLOBAL = '__PADIVU_EXTENSION_ID__';

export const PADIVU_EXTENSION_READY_EVENT = 'padivu-extension-bridge-ready';

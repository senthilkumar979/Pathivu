export const ImportMessageType = {
  PADIVU_IMPORT: 'PADIVU_IMPORT',
  PADIVU_IMPORT_PROGRESS: 'PADIVU_IMPORT_PROGRESS',
  PADIVU_IMPORT_READY: 'PADIVU_IMPORT_READY',
} as const;

export type ImportMessageTypeValue = (typeof ImportMessageType)[keyof typeof ImportMessageType];

export const ImportMessageSource = {
  EXTENSION: 'padivu-extension',
  WEB: 'padivu-web',
} as const;

export type ImportMessageSourceValue =
  (typeof ImportMessageSource)[keyof typeof ImportMessageSource];

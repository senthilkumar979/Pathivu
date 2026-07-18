const TITLE_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
};

export function createDefaultTitle(prefix = 'Recording', date: Date = new Date()): string {
  const formattedDate = new Intl.DateTimeFormat('en-US', TITLE_DATE_FORMAT).format(date);
  return `${prefix} — ${formattedDate}`;
}

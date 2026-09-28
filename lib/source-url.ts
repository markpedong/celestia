export const normalizeSourceUrl = (value: string): string | null => {
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  const input = value.trim();
  if (!input || input.length > 2048) return null;
  try {
    const url = new URL(input);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) return null;
    url.hash = '';
    return url.href;
  } catch {
    return null;
  }
};

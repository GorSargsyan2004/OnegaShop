const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export function isMediaUrl(val: unknown): val is string {
  return (
    typeof val === 'string' &&
    (val.startsWith('http://') ||
      val.startsWith('https://') ||
      val.startsWith('/') ||
      val.startsWith('data:'))
  );
}

export function resolveMediaUrl(val: string): string {
  if (val.startsWith('/uploads/')) {
    return `${API_URL}${val}`;
  }
  return val;
}

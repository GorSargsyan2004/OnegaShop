import * as crypto from 'crypto';
import * as dns from 'dns';
import * as fs from 'fs';
import * as net from 'net';
import * as path from 'path';

const MAX_MIRROR_BYTES = 5 * 1024 * 1024; // 5 MB
const FETCH_TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;

export function detectImageType(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  // GIF: GIF87a / GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return { mime: 'image/gif', ext: '.gif' };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: '.webp' };
  }
  return null;
}

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map((n) => parseInt(n, 10));
  if (parts.length !== 4 || parts.some((n) => isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateIP(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  const ipVersion = net.isIP(normalized);
  if (ipVersion === 4) {
    return isPrivateIPv4(normalized);
  }
  if (ipVersion === 6) {
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA
    if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
      return true; // link-local
    }
    const v4Mapped = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (v4Mapped) {
      return isPrivateIPv4(v4Mapped[1]);
    }
    return false;
  }
  return true;
}

async function assertPublicHttpUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Malformed URL');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Unsupported protocol');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Credentials in URL are not allowed');
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new Error('Non-standard port blocked');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'postgres' ||
    host === 'redis' ||
    host === 'api-gateway' ||
    host === 'auth-service' ||
    host === 'product-service'
  ) {
    throw new Error('Internal host blocked');
  }

  if (net.isIP(host)) {
    if (isPrivateIP(host)) {
      throw new Error('Private IP blocked');
    }
    return parsed;
  }

  const records = await dns.promises.lookup(host, { all: true });
  if (!records.length || records.some((r) => isPrivateIP(r.address))) {
    throw new Error('Resolved IP is private or invalid');
  }

  return parsed;
}

async function readResponseWithLimit(res: Response, maxBytes: number): Promise<Buffer> {
  const contentLengthHeader = res.headers.get('content-length');
  if (contentLengthHeader) {
    const declared = parseInt(contentLengthHeader, 10);
    if (!isNaN(declared) && declared > maxBytes) {
      throw new Error('Remote image exceeds 5 MB limit');
    }
  }

  if (!res.body) {
    const arr = await res.arrayBuffer();
    if (arr.byteLength > maxBytes) throw new Error('Remote image exceeds 5 MB limit');
    return Buffer.from(arr);
  }

  const reader = res.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error('Remote image exceeds 5 MB limit');
      }
      chunks.push(Buffer.from(value));
    }
  }

  return Buffer.concat(chunks, total);
}

/**
 * Downloads a single remote image safely (SSRF-checked on every redirect hop,
 * 5 MB cap, magic-byte validated) and saves it into uploads/ deduplicated by SHA-256.
 * Returns the local `/uploads/<hash>.<ext>` path, or `null` if download/validation fails.
 */
export async function mirrorSingleExternalImage(
  url: string,
  uploadsPath: string,
): Promise<string | null> {
  let currentUrl = url;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    try {
      await assertPublicHttpUrl(currentUrl);
    } catch {
      return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const res = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'image/avif,image/webp,image/apng,image/png,image/jpeg,image/gif,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location || hop === MAX_REDIRECTS) return null;
        currentUrl = new URL(location, currentUrl).toString();
        continue;
      }

      if (!res.ok) return null;

      const buffer = await readResponseWithLimit(res, MAX_MIRROR_BYTES);
      const detected = detectImageType(buffer);
      if (!detected) return null;

      if (!fs.existsSync(uploadsPath)) {
        fs.mkdirSync(uploadsPath, { recursive: true });
      }

      const hash = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 32);
      const filename = `m_${hash}${detected.ext}`;
      const filePath = path.join(uploadsPath, filename);

      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, buffer);
      }

      return `/uploads/${filename}`;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

/**
 * Mirrors a deduplicated batch of external image URLs with bounded concurrency.
 * Returns a Map<originalUrl, localUploadUrl> for URLs that succeeded.
 */
export async function mirrorExternalImagesBatch(
  urls: string[],
  uploadsPath: string,
  concurrency = 6,
): Promise<{ mapped: Map<string, string>; failedCount: number }> {
  const uniqueUrls = Array.from(
    new Set(urls.filter((u) => /^https?:\/\//i.test(u))),
  );
  const mapped = new Map<string, string>();
  let failedCount = 0;

  if (uniqueUrls.length === 0) {
    return { mapped, failedCount };
  }

  let cursor = 0;
  const workers = Array.from(
    { length: Math.min(concurrency, uniqueUrls.length) },
    async () => {
      while (cursor < uniqueUrls.length) {
        const idx = cursor++;
        const url = uniqueUrls[idx];
        const localUrl = await mirrorSingleExternalImage(url, uploadsPath);
        if (localUrl) {
          mapped.set(url, localUrl);
        } else {
          failedCount += 1;
        }
      }
    },
  );

  await Promise.all(workers);
  return { mapped, failedCount };
}

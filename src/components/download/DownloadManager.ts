export interface ProgressEvent {
  downloaded: number;
  total: number;
  speed: number;
  percent: number;
}

type ProgressListener = (event: ProgressEvent) => void;

const CHUNK_COUNT = 4;
const MAX_RETRIES = 3;
const CHUNK_TIMEOUT_MS = 30_000;
const SPEED_SAMPLE_MS = 400;

export class DownloadManager {
  private listeners: Map<string, ProgressListener[]> = new Map();
  private controllers: AbortController[] = [];
  private cancelled = false;

  on(event: 'progress', listener: ProgressListener): this {
    const existing = this.listeners.get(event) ?? [];
    this.listeners.set(event, [...existing, listener]);
    return this;
  }

  private emit(event: 'progress', data: ProgressEvent): void {
    (this.listeners.get(event) ?? []).forEach((fn) => fn(data));
  }

  cancel(): void {
    this.cancelled = true;
    this.controllers.forEach((ctrl) => ctrl.abort());
    this.controllers = [];
  }

  private async resolveDirectUrl(url: string): Promise<string> {
    if (!url.startsWith('/api/download')) return url;

    const resolveCtrl = new AbortController();
    this.controllers.push(resolveCtrl);
    const separator = url.includes('?') ? '&' : '?';
    const res = await fetch(`${url}${separator}resolve=1`, {
      method: 'GET',
      signal: resolveCtrl.signal,
    });

    if (!res.ok) {
      let msg = `Download authorization failed (HTTP ${res.status})`;
      try {
        const body = (await res.json()) as { error?: string };
        if (body?.error) msg = body.error;
      } catch {
        // Ignore JSON parse error
      }
      throw new Error(msg);
    }

    const data = (await res.json()) as { url?: string };
    if (!data?.url) {
      throw new Error('Authorized media URL was not returned by the server.');
    }
    return data.url;
  }

  async start(url: string, filename: string): Promise<void> {
    this.cancelled = false;
    this.controllers = [];

    const directUrl = await this.resolveDirectUrl(url);
    if (this.cancelled) throw new DOMException('Cancelled', 'AbortError');

    const headCtrl = new AbortController();
    this.controllers.push(headCtrl);

    let total = 0;
    let supportsRanges = false;

    try {
      const headTimer = setTimeout(() => headCtrl.abort(), 10_000);
      const head = await fetch(directUrl, { method: 'HEAD', signal: headCtrl.signal });
      clearTimeout(headTimer);
      if (head.ok) {
        total = parseInt(head.headers.get('content-length') ?? '0', 10);
        supportsRanges =
          head.headers.get('accept-ranges')?.toLowerCase() === 'bytes' &&
          total > CHUNK_COUNT * 1024;
      }
    } catch (err) {
      if (this.cancelled) throw new DOMException('Cancelled', 'AbortError');
      // Fall back to single-stream download if HEAD fails or times out
    }

    if (this.cancelled) throw new DOMException('Cancelled', 'AbortError');

    try {
      const buffer =
        supportsRanges && total > 0
          ? await this.chunkedDownload(directUrl, total)
          : await this.streamDownload(directUrl);

      if (this.cancelled) throw new DOMException('Cancelled', 'AbortError');

      if (total > 0 && buffer.byteLength !== total) {
        throw new Error(
          `Integrity check failed: expected ${total} bytes, received ${buffer.byteLength} bytes.`
        );
      }

      await this.saveFile(buffer, filename);
    } catch (err) {
      if (this.cancelled || (err instanceof DOMException && err.name === 'AbortError')) {
        throw err;
      }
      // If cross-origin CORS blocks fetch() reading the CDN directly, trigger browser-native download
      if (err instanceof TypeError && typeof window !== 'undefined') {
        this.triggerBrowserFallback(directUrl, filename);
        return;
      }
      throw err;
    }
  }

  private triggerBrowserFallback(directUrl: string, filename: string): void {
    const anchor = document.createElement('a');
    anchor.href = directUrl;
    anchor.download = filename;
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    this.emit('progress', { downloaded: 0, total: 0, speed: 0, percent: 100 });
  }

  private async chunkedDownload(url: string, total: number): Promise<ArrayBuffer> {
    const chunkSize = Math.ceil(total / CHUNK_COUNT);
    const chunks: ArrayBuffer[] = new Array(CHUNK_COUNT);
    const chunkDownloaded: number[] = new Array(CHUNK_COUNT).fill(0);
    let lastSampleTime = Date.now();
    let lastSampleBytes = 0;
    let speed = 0;
    let fallbackToSingleStream = false;

    const emitProgress = () => {
      const downloaded = chunkDownloaded.reduce((sum, n) => sum + n, 0);
      const now = Date.now();
      const elapsed = (now - lastSampleTime) / 1000;
      if (elapsed >= SPEED_SAMPLE_MS / 1000) {
        speed = Math.max(0, (downloaded - lastSampleBytes) / elapsed);
        lastSampleTime = now;
        lastSampleBytes = downloaded;
      }
      this.emit('progress', {
        downloaded,
        total,
        speed,
        percent: total > 0 ? Math.min(100, (downloaded / total) * 100) : 0,
      });
    };

    const fetchChunk = async (index: number, attempt = 0): Promise<void> => {
      if (this.cancelled || fallbackToSingleStream) {
        throw new DOMException('Cancelled', 'AbortError');
      }

      const start = index * chunkSize;
      const end = Math.min(start + chunkSize - 1, total - 1);
      const expectedBytes = end - start + 1;
      const ctrl = new AbortController();
      this.controllers.push(ctrl);
      chunkDownloaded[index] = 0;

      const timeoutId = setTimeout(() => ctrl.abort(), CHUNK_TIMEOUT_MS);

      try {
        const res = await fetch(url, {
          headers: { Range: `bytes=${start}-${end}` },
          signal: ctrl.signal,
        });

        // If the server ignored Range and returned 200 OK instead of 206, abort chunks and use single stream
        if (res.status === 200) {
          fallbackToSingleStream = true;
          this.controllers.forEach((c) => {
            if (c !== ctrl) c.abort();
          });
          ctrl.abort();
          throw new Error('RANGE_IGNORED');
        }

        if (res.status !== 206 || !res.body) {
          throw new Error(`Chunk ${index} HTTP ${res.status}`);
        }

        const reader = res.body.getReader();
        const chunkParts: Uint8Array[] = [];

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (this.cancelled) throw new DOMException('Cancelled', 'AbortError');
          chunkParts.push(value);
          chunkDownloaded[index] += value.byteLength;
          emitProgress();
        }

        const chunkLength = chunkParts.reduce((s, p) => s + p.byteLength, 0);
        if (chunkLength !== expectedBytes) {
          throw new Error(
            `Chunk ${index} incomplete: expected ${expectedBytes} bytes, got ${chunkLength}`
          );
        }

        const merged = new Uint8Array(chunkLength);
        let offset = 0;
        for (const part of chunkParts) {
          merged.set(part, offset);
          offset += part.byteLength;
        }
        chunks[index] = merged.buffer;
      } catch (err) {
        if (err instanceof Error && err.message === 'RANGE_IGNORED') throw err;
        if (this.cancelled) throw new DOMException('Cancelled', 'AbortError');
        if (attempt < MAX_RETRIES) {
          chunkDownloaded[index] = 0;
          emitProgress();
          await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
          return fetchChunk(index, attempt + 1);
        }
        throw err;
      } finally {
        clearTimeout(timeoutId);
      }
    };

    try {
      await Promise.all(
        Array.from({ length: CHUNK_COUNT }, (_, i) => fetchChunk(i))
      );
    } catch (err) {
      if (fallbackToSingleStream && !this.cancelled) {
        this.controllers = [];
        return this.streamDownload(url);
      }
      throw err;
    }

    const totalLength = chunks.reduce((s, c) => s + c.byteLength, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      result.set(new Uint8Array(chunk), offset);
      offset += chunk.byteLength;
    }

    return result.buffer;
  }

  private async streamDownload(url: string): Promise<ArrayBuffer> {
    const ctrl = new AbortController();
    this.controllers.push(ctrl);

    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok || !res.body) throw new Error(`Download failed with HTTP ${res.status}`);

    const total = parseInt(res.headers.get('content-length') ?? '0', 10);
    const reader = res.body.getReader();
    const parts: Uint8Array[] = [];
    let downloaded = 0;
    let lastSampleTime = Date.now();
    let lastSampleBytes = 0;
    let speed = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (this.cancelled) throw new DOMException('Cancelled', 'AbortError');
      parts.push(value);
      downloaded += value.byteLength;

      const now = Date.now();
      const elapsed = (now - lastSampleTime) / 1000;
      if (elapsed >= SPEED_SAMPLE_MS / 1000) {
        speed = Math.max(0, (downloaded - lastSampleBytes) / elapsed);
        lastSampleTime = now;
        lastSampleBytes = downloaded;
      }

      this.emit('progress', {
        downloaded,
        total,
        speed,
        percent: total > 0 ? Math.min(100, (downloaded / total) * 100) : 0,
      });
    }

    const length = parts.reduce((s, p) => s + p.byteLength, 0);
    if (total > 0 && length !== total) {
      throw new Error(`Incomplete download: expected ${total} bytes, got ${length} bytes.`);
    }

    const result = new Uint8Array(length);
    let offset = 0;
    for (const part of parts) {
      result.set(part, offset);
      offset += part.byteLength;
    }

    this.emit('progress', {
      downloaded,
      total: total || downloaded,
      speed,
      percent: 100,
    });

    return result.buffer;
  }

  private async saveFile(buffer: ArrayBuffer, filename: string): Promise<void> {
    if (typeof window === 'undefined') return;

    const ext = filename.split('.').pop()?.toLowerCase() ?? 'bin';
    const mimeType =
      ext === 'mp3' ? 'audio/mpeg' : ext === 'mp4' ? 'video/mp4' : 'application/octet-stream';

    if ('showSaveFilePicker' in window) {
      try {
        const picker = (
          window as Window &
            typeof globalThis & {
              showSaveFilePicker: (opts: unknown) => Promise<FileSystemFileHandle>;
            }
        ).showSaveFilePicker;
        const handle = await picker({
          suggestedName: filename,
          types: [
            {
              description: `${ext.toUpperCase()} File`,
              accept: { [mimeType]: [`.${ext}`] },
            },
          ],
        });
        const writable = await handle.createWritable();
        await writable.write(buffer);
        await writable.close();
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }

    const blob = new Blob([buffer], { type: mimeType });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
  }
}

import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as zlib from 'zlib';
import * as crypto from 'crypto';
import { spawn } from 'child_process';
import { pipeline } from 'stream/promises';
import { ProductRedisService } from '../product/product-redis.service';
import { PrismaService } from '../prisma.service';

const BACKUP_LOCK_KEY = 'onegashop:backup:lock';
const BACKUP_LOCK_TTL_SECONDS = 180;

// Strict allow-list for backup filenames (prevents path traversal & shell injection)
const VALID_BACKUP_FILENAME_RE =
  /^onegashop_(?:(manual|pre_restore)_)?(\d{8})_(\d{6})\.sql\.gz$/;

export type BackupKind = 'hourly' | 'manual' | 'pre_restore';

export interface BackupFileInfo {
  filename: string;
  kind: BackupKind;
  createdAt: string;
  sizeBytes: number;
}

export interface RestoreBackupResult {
  restoredFrom: string;
  preRestoreBackup: BackupFileInfo;
  durationMs: number;
  message: string;
}

export function assertValidBackupFilename(filename: string): string {
  const trimmed = (filename || '').trim();
  if (!VALID_BACKUP_FILENAME_RE.test(trimmed)) {
    throw new BadRequestException('Invalid backup filename.');
  }
  return trimmed;
}

export function parseBackupFilenameMeta(
  filename: string,
  fallbackMtime: Date,
): { kind: BackupKind; createdAt: Date } | null {
  const match = VALID_BACKUP_FILENAME_RE.exec(filename);
  if (!match) return null;

  const prefix = match[1];
  const kind: BackupKind =
    prefix === 'pre_restore' ? 'pre_restore' : prefix === 'manual' ? 'manual' : 'hourly';

  const datePart = match[2]; // YYYYMMDD
  const timePart = match[3]; // HHMMSS (UTC)
  const year = Number(datePart.slice(0, 4));
  const month = Number(datePart.slice(4, 6)) - 1;
  const day = Number(datePart.slice(6, 8));
  const hour = Number(timePart.slice(0, 2));
  const min = Number(timePart.slice(2, 4));
  const sec = Number(timePart.slice(4, 6));

  const parsedDate = new Date(Date.UTC(year, month, day, hour, min, sec));
  const createdAt = Number.isFinite(parsedDate.getTime()) ? parsedDate : fallbackMtime;

  return { kind, createdAt };
}

function formatUtcTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}_` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`
  );
}

/**
 * Resolves PostgreSQL CLI connection args + PGPASSWORD env from DATABASE_URL.
 */
function resolvePostgresCliConfig(): {
  args: string[];
  env: NodeJS.ProcessEnv;
} {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new InternalServerErrorException('DATABASE_URL is not configured.');
  }
  const parsed = new URL(rawUrl);
  const host = parsed.hostname || 'postgres';
  const port = parsed.port || '5432';
  const user = decodeURIComponent(parsed.username || 'postgres');
  const password = decodeURIComponent(parsed.password || '');
  const database = parsed.pathname.replace(/^\/+/, '') || 'onegashop';

  return {
    args: ['-h', host, '-p', port, '-U', user, '-d', database],
    env: {
      ...process.env,
      PGPASSWORD: password,
    },
  };
}

@Injectable()
export class BackupService {
  private readonly logger = new Logger(BackupService.name);

  constructor(
    private readonly redis: ProductRedisService,
    private readonly prisma: PrismaService,
  ) {}

  getBackupDir(): string {
    return (process.env.BACKUP_DIR || '/backup').trim() || '/backup';
  }

  getMaxBackups(): number {
    const parsed = parseInt(process.env.BACKUP_MAX_KEEP || '100', 10);
    return Number.isFinite(parsed) && parsed >= 5 && parsed <= 1000 ? parsed : 100;
  }

  private ensureBackupDir(): string {
    const dir = this.getBackupDir();
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return dir;
  }

  private resolveSafePath(filename: string): string {
    const validName = assertValidBackupFilename(filename);
    const dir = path.resolve(this.ensureBackupDir());
    const fullPath = path.resolve(dir, validName);
    if (path.dirname(fullPath) !== dir) {
      throw new BadRequestException('Invalid backup path.');
    }
    return fullPath;
  }

  /**
   * Lists all valid timestamped backups sorted newest-first.
   */
  async listBackups(): Promise<{
    maxKeep: number;
    count: number;
    totalSizeBytes: number;
    latestBackup: BackupFileInfo | null;
    backups: BackupFileInfo[];
  }> {
    const dir = this.ensureBackupDir();
    const entries = await fs.promises.readdir(dir);

    const backups: BackupFileInfo[] = [];
    for (const entry of entries) {
      if (!VALID_BACKUP_FILENAME_RE.test(entry)) continue;
      const fullPath = path.join(dir, entry);
      try {
        const stat = await fs.promises.stat(fullPath);
        if (!stat.isFile() || stat.size === 0) continue;
        const meta = parseBackupFilenameMeta(entry, stat.mtime);
        if (!meta) continue;
        backups.push({
          filename: entry,
          kind: meta.kind,
          createdAt: meta.createdAt.toISOString(),
          sizeBytes: stat.size,
        });
      } catch {
        // Ignore transient files being rotated
      }
    }

    backups.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const totalSizeBytes = backups.reduce((sum, b) => sum + b.sizeBytes, 0);
    return {
      maxKeep: this.getMaxBackups(),
      count: backups.length,
      totalSizeBytes,
      latestBackup: backups[0] || null,
      backups,
    };
  }

  /**
   * Verifies that a backup file is a valid gzip archive containing a PostgreSQL SQL dump.
   */
  async verifyBackupArchive(filePath: string): Promise<void> {
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Backup file not found.');
    }

    const stat = await fs.promises.stat(filePath);
    if (!stat.isFile() || stat.size < 20) {
      throw new BadRequestException('Backup file is empty or corrupted.');
    }

    // Stream-decompress entire archive to guarantee gzip CRC integrity and inspect SQL header
    let headerSnippet = '';
    const gunzip = zlib.createGunzip();
    const readStream = fs.createReadStream(filePath);

    try {
      await new Promise<void>((resolve, reject) => {
        gunzip.on('data', (chunk: Buffer) => {
          if (headerSnippet.length < 512) {
            headerSnippet += chunk.toString('utf8', 0, Math.min(chunk.length, 512));
          }
        });
        readStream.on('error', reject);
        gunzip.on('error', reject);
        gunzip.on('end', resolve);
        readStream.pipe(gunzip);
      });
    } catch {
      throw new BadRequestException('Backup archive failed gzip integrity verification.');
    }

    if (
      !headerSnippet.includes('PostgreSQL database dump') &&
      !headerSnippet.includes('SET statement_timeout') &&
      !headerSnippet.includes('CREATE TABLE')
    ) {
      throw new BadRequestException('Backup file does not appear to be a valid PostgreSQL dump.');
    }
  }

  /**
   * Enforces the configured retention limit (default 100), deleting oldest backups first.
   */
  async enforceRetention(protectedFilename?: string): Promise<number> {
    const dir = this.ensureBackupDir();
    const maxKeep = this.getMaxBackups();
    const { backups } = await this.listBackups();

    if (backups.length <= maxKeep) {
      return 0;
    }

    let removed = 0;
    let kept = 0;
    for (const item of backups) {
      if (item.filename === protectedFilename) {
        kept++;
        continue;
      }
      if (kept < maxKeep) {
        kept++;
        continue;
      }
      try {
        await fs.promises.unlink(path.join(dir, item.filename));
        removed++;
      } catch {
        // Ignore already removed file
      }
    }
    return removed;
  }

  /**
   * Executes pg_dump directly (no shell) into an atomic gzipped archive and verifies CRC.
   */
  protected async runPgDumpToFile(kind: 'manual' | 'pre_restore'): Promise<BackupFileInfo> {
    const dir = this.ensureBackupDir();
    const prefix = kind === 'pre_restore' ? 'onegashop_pre_restore_' : 'onegashop_manual_';
    const now = new Date();
    let filename = `${prefix}${formatUtcTimestamp(now)}.sql.gz`;
    let targetPath = path.join(dir, filename);

    // Avoid filename collision if two backups happen within the same second
    if (fs.existsSync(targetPath)) {
      const plusOne = new Date(now.getTime() + 1000);
      filename = `${prefix}${formatUtcTimestamp(plusOne)}.sql.gz`;
      targetPath = path.join(dir, filename);
    }

    const tmpPath = `${targetPath}.tmp`;
    const { args, env } = resolvePostgresCliConfig();
    const dumpArgs = [...args, '--no-owner', '--no-acl', '--clean', '--if-exists'];

    const pgDump = spawn('pg_dump', dumpArgs, {
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stderrText = '';
    pgDump.stderr.on('data', (chunk: Buffer) => {
      stderrText += chunk.toString('utf8');
    });

    const exitPromise = new Promise<number>((resolve, reject) => {
      pgDump.on('error', reject);
      pgDump.on('close', (code) => resolve(code ?? 1));
    });

    try {
      const gzip = zlib.createGzip({ level: 9 });
      const writeStream = fs.createWriteStream(tmpPath);
      await pipeline(pgDump.stdout, gzip, writeStream);

      const exitCode = await exitPromise;
      if (exitCode !== 0) {
        throw new Error(stderrText.trim() || `pg_dump exited with code ${exitCode}`);
      }

      await this.verifyBackupArchive(tmpPath);
      await fs.promises.rename(tmpPath, targetPath);

      // Update latest.sql.gz atomically
      const latestTmp = path.join(dir, 'latest.sql.gz.tmp');
      await fs.promises.copyFile(targetPath, latestTmp);
      await fs.promises.rename(latestTmp, path.join(dir, 'latest.sql.gz'));

      const stat = await fs.promises.stat(targetPath);
      const meta = parseBackupFilenameMeta(filename, stat.mtime)!;

      await this.enforceRetention(filename);

      return {
        filename,
        kind: meta.kind,
        createdAt: meta.createdAt.toISOString(),
        sizeBytes: stat.size,
      };
    } catch (err: any) {
      await fs.promises.unlink(tmpPath).catch(() => {});
      this.logger.error(`Backup creation (${kind}) failed: ${err?.message || err}`);
      throw new InternalServerErrorException(
        `Failed to create database backup: ${err?.message || 'Unknown error'}`,
      );
    }
  }

  /**
   * Executes psql restore inside a single atomic transaction (ON_ERROR_STOP=1 --single-transaction)
   * so partial/corrupted restores automatically roll back.
   */
  protected async runPsqlRestoreFromFile(filePath: string): Promise<void> {
    const { args, env } = resolvePostgresCliConfig();
    const psqlArgs = [
      ...args,
      '--single-transaction',
      '--set',
      'ON_ERROR_STOP=1',
      '--quiet',
    ];

    const psql = spawn('psql', psqlArgs, {
      env: {
        ...env,
        PGOPTIONS: '-c lock_timeout=15000',
      },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stderrText = '';
    psql.stderr.on('data', (chunk: Buffer) => {
      stderrText += chunk.toString('utf8');
    });

    const exitPromise = new Promise<number>((resolve, reject) => {
      psql.on('error', reject);
      psql.on('close', (code) => resolve(code ?? 1));
    });

    const readStream = fs.createReadStream(filePath);
    const gunzip = zlib.createGunzip();

    try {
      await pipeline(readStream, gunzip, psql.stdin);
      const exitCode = await exitPromise;
      if (exitCode !== 0) {
        throw new Error(stderrText.trim() || `psql exited with code ${exitCode}`);
      }
    } catch (err: any) {
      const detail = stderrText.trim() || err?.message || 'Unknown restore error';
      this.logger.error(`Database restore failed (rolled back): ${detail}`);
      throw new InternalServerErrorException(`Database restore failed and was rolled back: ${detail}`);
    }
  }

  async createManualBackup(): Promise<BackupFileInfo> {
    const lockToken = crypto.randomUUID();
    const locked = await this.redis.acquireLock(
      BACKUP_LOCK_KEY,
      lockToken,
      BACKUP_LOCK_TTL_SECONDS,
    );
    if (!locked) {
      throw new ConflictException('A backup or restore operation is already in progress.');
    }

    try {
      const created = await this.runPgDumpToFile('manual');
      this.logger.log(`Created manual database backup: ${created.filename} (${created.sizeBytes} bytes)`);
      return created;
    } finally {
      await this.redis.releaseLock(BACKUP_LOCK_KEY, lockToken).catch(() => {});
    }
  }

  /**
   * Best-practice safe restore workflow:
   * 1. Acquire distributed Redis lock
   * 2. Verify target backup exists & passes full gzip + SQL header integrity check
   * 3. Automatically capture & verify a pre-restore safety snapshot of the current DB (abort if this fails!)
   * 4. Restore target backup inside a single PostgreSQL transaction (rolls back on any error)
   * 5. Enforce 100-backup cap while keeping the new pre-restore safety snapshot intact
   */
  async restoreBackup(rawFilename: string): Promise<RestoreBackupResult> {
    const filename = assertValidBackupFilename(rawFilename);
    const targetPath = this.resolveSafePath(filename);

    const lockToken = crypto.randomUUID();
    const locked = await this.redis.acquireLock(
      BACKUP_LOCK_KEY,
      lockToken,
      BACKUP_LOCK_TTL_SECONDS,
    );
    if (!locked) {
      throw new ConflictException('A backup or restore operation is already in progress.');
    }

    const startedAt = Date.now();
    try {
      // 1. Verify target archive BEFORE touching live database
      await this.verifyBackupArchive(targetPath);

      // 2. Capture mandatory pre-restore safety backup so admin can always roll back
      this.logger.log(`Creating mandatory pre-restore safety backup before restoring ${filename}...`);
      const preRestoreBackup = await this.runPgDumpToFile('pre_restore');

      // 3. Apply target backup transactionally
      this.logger.log(`Restoring PostgreSQL database from ${filename}...`);
      await this.runPsqlRestoreFromFile(targetPath);

      // Verify Prisma can query immediately after restore
      await this.prisma.$queryRaw`SELECT 1`;

      const durationMs = Date.now() - startedAt;
      this.logger.log(
        `Database restored cleanly from ${filename} in ${durationMs}ms (rollback snapshot: ${preRestoreBackup.filename})`,
      );

      return {
        restoredFrom: filename,
        preRestoreBackup,
        durationMs,
        message: `Restored ${filename}. Previous database saved to ${preRestoreBackup.filename}.`,
      };
    } finally {
      await this.redis.releaseLock(BACKUP_LOCK_KEY, lockToken).catch(() => {});
    }
  }

  async getDownloadInfo(rawFilename: string): Promise<{ filename: string; filePath: string }> {
    const filename = assertValidBackupFilename(rawFilename);
    const filePath = this.resolveSafePath(filename);
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Backup file not found.');
    }
    return { filename, filePath };
  }
}

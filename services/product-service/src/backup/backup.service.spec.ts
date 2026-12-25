import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as zlib from 'zlib';
import { BadRequestException, ConflictException } from '@nestjs/common';
import {
  assertValidBackupFilename,
  BackupService,
  parseBackupFilenameMeta,
} from './backup.service';

describe('BackupService security, integrity & pre-restore safety', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'onega-backup-test-'));
    process.env.BACKUP_DIR = tmpDir;
    process.env.BACKUP_MAX_KEEP = '5';
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    delete process.env.BACKUP_DIR;
    delete process.env.BACKUP_MAX_KEEP;
  });

  describe('assertValidBackupFilename & parseBackupFilenameMeta', () => {
    it('accepts hourly, manual, and pre_restore filenames and parses UTC timestamps', () => {
      expect(assertValidBackupFilename('onegashop_20261225_162309.sql.gz')).toBe(
        'onegashop_20261225_162309.sql.gz',
      );
      expect(assertValidBackupFilename('onegashop_manual_20261225_162309.sql.gz')).toBe(
        'onegashop_manual_20261225_162309.sql.gz',
      );
      expect(assertValidBackupFilename('onegashop_pre_restore_20261225_162309.sql.gz')).toBe(
        'onegashop_pre_restore_20261225_162309.sql.gz',
      );

      const meta = parseBackupFilenameMeta(
        'onegashop_pre_restore_20261225_162309.sql.gz',
        new Date(),
      );
      expect(meta?.kind).toBe('pre_restore');
      expect(meta?.createdAt.toISOString()).toBe('2026-12-25T16:23:09.000Z');
    });

    it.each([
      '../etc/passwd',
      'latest.sql.gz',
      'onegashop_20261225_162309.sql.gz; rm -rf /',
      'onegashop_20261225_162309.sql',
      'uploads_latest.tar.gz',
      '',
    ])('rejects invalid filename "%s"', (badName) => {
      expect(() => assertValidBackupFilename(badName)).toThrow(BadRequestException);
    });
  });

  describe('verifyBackupArchive', () => {
    const makeService = () =>
      new BackupService(
        { acquireLock: jest.fn().mockResolvedValue(true), releaseLock: jest.fn().mockResolvedValue(undefined) } as any,
        { $queryRaw: jest.fn().mockResolvedValue([1]) } as any,
      );

    it('accepts valid gzipped PostgreSQL SQL dumps', async () => {
      const file = path.join(tmpDir, 'onegashop_20261225_120000.sql.gz');
      fs.writeFileSync(
        file,
        zlib.gzipSync('--\n-- PostgreSQL database dump\n--\nCREATE TABLE public."Product" (id int);'),
      );
      await expect(makeService().verifyBackupArchive(file)).resolves.toBeUndefined();
    });

    it('rejects corrupted gzip or non-SQL payload', async () => {
      const corrupt = path.join(tmpDir, 'onegashop_20261225_120001.sql.gz');
      fs.writeFileSync(corrupt, Buffer.from('not-a-gzip-stream-at-all-1234567890'));
      await expect(makeService().verifyBackupArchive(corrupt)).rejects.toThrow(BadRequestException);

      const nonSql = path.join(tmpDir, 'onegashop_20261225_120002.sql.gz');
      fs.writeFileSync(nonSql, zlib.gzipSync('hello world this is not a postgres dump'));
      await expect(makeService().verifyBackupArchive(nonSql)).rejects.toThrow(BadRequestException);
    });
  });

  describe('restoreBackup safety workflow', () => {
    it('creates a pre_restore safety snapshot BEFORE restoring and releases lock', async () => {
      const targetName = 'onegashop_20261225_100000.sql.gz';
      const targetPath = path.join(tmpDir, targetName);
      fs.writeFileSync(
        targetPath,
        zlib.gzipSync('-- PostgreSQL database dump\nCREATE TABLE public."Product" (id int);'),
      );

      const redis: any = {
        acquireLock: jest.fn().mockResolvedValue(true),
        releaseLock: jest.fn().mockResolvedValue(undefined),
      };
      const prisma: any = {
        $queryRaw: jest.fn().mockResolvedValue([1]),
      };

      const callOrder: string[] = [];
      class TestableBackupService extends BackupService {
        protected override async runPgDumpToFile(kind: 'manual' | 'pre_restore') {
          callOrder.push(`dump:${kind}`);
          return {
            filename: 'onegashop_pre_restore_20261225_163000.sql.gz',
            kind,
            createdAt: '2026-12-25T16:30:00.000Z',
            sizeBytes: 2048,
          };
        }
        protected override async runPsqlRestoreFromFile(fp: string) {
          callOrder.push(`restore:${path.basename(fp)}`);
        }
      }

      const svc = new TestableBackupService(redis, prisma);
      const res = await svc.restoreBackup(targetName);

      expect(callOrder).toEqual(['dump:pre_restore', `restore:${targetName}`]);
      expect(res.preRestoreBackup.kind).toBe('pre_restore');
      expect(redis.releaseLock).toHaveBeenCalledTimes(1);
    });

    it('aborts restore if pre_restore safety backup fails (never overwrites live DB)', async () => {
      const targetName = 'onegashop_20261225_100000.sql.gz';
      const targetPath = path.join(tmpDir, targetName);
      fs.writeFileSync(
        targetPath,
        zlib.gzipSync('-- PostgreSQL database dump\nCREATE TABLE public."Product" (id int);'),
      );

      const redis: any = {
        acquireLock: jest.fn().mockResolvedValue(true),
        releaseLock: jest.fn().mockResolvedValue(undefined),
      };
      const prisma: any = { $queryRaw: jest.fn() };
      const restoreSpy = jest.fn();

      class FailingPreBackupService extends BackupService {
        protected override async runPgDumpToFile(): Promise<any> {
          throw new Error('Disk full');
        }
        protected override async runPsqlRestoreFromFile(fp: string) {
          restoreSpy(fp);
        }
      }

      const svc = new FailingPreBackupService(redis, prisma);
      await expect(svc.restoreBackup(targetName)).rejects.toThrow('Disk full');
      expect(restoreSpy).not.toHaveBeenCalled();
      expect(redis.releaseLock).toHaveBeenCalledTimes(1);
    });

    it('rejects concurrent restore with ConflictException when Redis lock is held', async () => {
      const targetName = 'onegashop_20261225_100000.sql.gz';
      const redis: any = { acquireLock: jest.fn().mockResolvedValue(false), releaseLock: jest.fn() };
      const prisma: any = {};
      const svc = new BackupService(redis, prisma);
      await expect(svc.restoreBackup(targetName)).rejects.toThrow(ConflictException);
    });
  });
});

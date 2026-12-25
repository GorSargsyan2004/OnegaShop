'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  HardDrive,
  RotateCcw,
  Download,
  Plus,
  RefreshCw,
  ShieldCheck,
  Check,
  X,
  CheckCircle2,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useAdminText, extractApiError, formatArmsoftSyncAgo } from './adminI18n';
import styles from './admin.module.css';

interface AdminBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChanged: (message: string) => void;
}

interface BackupItem {
  filename: string;
  kind: 'hourly' | 'manual' | 'pre_restore';
  createdAt: string;
  sizeBytes: number;
}

interface BackupListResponse {
  maxKeep: number;
  count: number;
  totalSizeBytes: number;
  latestBackup: BackupItem | null;
  backups: BackupItem[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminBackupModal({
  isOpen,
  onClose,
  onChanged,
}: AdminBackupModalProps) {
  const { lang } = useLanguage();
  const t = useAdminText(lang);

  const [data, setData] = useState<BackupListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [confirmingFile, setConfirmingFile] = useState<string | null>(null);
  const [restoringFile, setRestoringFile] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSafetyFile, setLastSafetyFile] = useState<string | null>(null);

  const isBusy = creating || restoringFile !== null;

  const fetchBackups = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/backups`, {
        credentials: 'include',
      });
      if (res.ok) {
        const payload: BackupListResponse = await res.json();
        setData(payload);
        setErrorMsg(null);
      } else {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(extractApiError(err, 'Failed to load backups.'));
      }
    } catch {
      setErrorMsg('Network error while loading backups.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setConfirmingFile(null);
      setErrorMsg(null);
      setLastSafetyFile(null);
      return;
    }
    fetchBackups();
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) {
        if (confirmingFile) setConfirmingFile(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, isBusy, confirmingFile, onClose, fetchBackups]);

  const handleCreateBackup = async () => {
    if (isBusy) return;
    setCreating(true);
    setErrorMsg(null);
    setLastSafetyFile(null);
    try {
      const res = await fetch(`${API_URL}/api/admin/backups`, {
        method: 'POST',
        credentials: 'include',
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok) {
        await fetchBackups();
        onChanged(t('backupCreated'));
      } else {
        setErrorMsg(extractApiError(payload, 'Failed to create backup.'));
      }
    } catch {
      setErrorMsg('Network error while creating backup.');
    } finally {
      setCreating(false);
    }
  };

  const handleRestoreBackup = async (filename: string) => {
    if (isBusy) return;
    setRestoringFile(filename);
    setErrorMsg(null);
    setLastSafetyFile(null);
    try {
      const res = await fetch(
        `${API_URL}/api/admin/backups/${encodeURIComponent(filename)}/restore`,
        {
          method: 'POST',
          credentials: 'include',
        },
      );
      const payload = await res.json().catch(() => ({}));
      if (res.ok) {
        setConfirmingFile(null);
        if (payload?.preRestoreBackup?.filename) {
          setLastSafetyFile(payload.preRestoreBackup.filename);
        }
        await fetchBackups();
        onChanged(t('backupRestored'));
      } else {
        setErrorMsg(extractApiError(payload, 'Failed to restore backup.'));
      }
    } catch {
      setErrorMsg('Network error while restoring backup.');
    } finally {
      setRestoringFile(null);
    }
  };

  const renderKindBadge = (kind: BackupItem['kind']) => {
    if (kind === 'pre_restore') {
      return (
        <span className={`${styles.badge} ${styles.backupKindSafety}`}>
          {t('backupTypePreRestore')}
        </span>
      );
    }
    if (kind === 'manual') {
      return (
        <span className={`${styles.badge} ${styles.backupKindManual}`}>
          {t('backupTypeManual')}
        </span>
      );
    }
    return (
      <span className={`${styles.badge} ${styles.backupKindHourly}`}>
        {t('backupTypeHourly')}
      </span>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="admin-backup-overlay"
          className={styles.modalOverlay}
          style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: 0.2 }}
          onClick={() => !isBusy && onClose()}
        >
          <motion.div
            className={styles.armsoftModal}
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <button
              type="button"
              className={styles.modalCloseBtn}
              onClick={onClose}
              disabled={isBusy}
              aria-label="Close"
            >
              <X size={16} />
            </button>

            <div className={styles.armsoftHeaderRow}>
              <div>
                <h3
                  className={styles.confirmTitle}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <HardDrive size={20} color="var(--salmon)" />
                  {t('backupsTitle')}
                </h3>
                <p className={styles.confirmMessage} style={{ marginBottom: 0 }}>
                  {t('backupsSubtitle')}
                </p>
              </div>
              <div className={styles.armsoftBadges}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={fetchBackups}
                  disabled={loading || isBusy}
                >
                  <RefreshCw size={14} className={loading ? styles.spinIcon : undefined} />
                </button>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={handleCreateBackup}
                  disabled={isBusy}
                >
                  <Plus size={15} />
                  {creating ? t('backupCreating') : t('backupNowBtn')}
                </button>
              </div>
            </div>

            {/* Compact Metrics Strip */}
            <div className={styles.armsoftMetaStrip}>
              <div>
                <span className={styles.armsoftMetaLabel}>{t('backupCountLabel')}</span>
                <strong>
                  {data ? `${data.count} / ${data.maxKeep}` : '—'}
                </strong>
              </div>
              <div>
                <span className={styles.armsoftMetaLabel}>{t('backupStorageLabel')}</span>
                <strong>{data ? formatBytes(data.totalSizeBytes) : '—'}</strong>
              </div>
              <div>
                <span className={styles.armsoftMetaLabel}>{t('backupLatestLabel')}</span>
                <strong>
                  {data?.latestBackup
                    ? formatArmsoftSyncAgo(data.latestBackup.createdAt, lang)
                    : t('armsoftNever')}
                </strong>
              </div>
            </div>

            {/* Safe Pre-Restore Callout */}
            <div className={styles.backupSafetyCallout}>
              <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: '1px' }} />
              <span>{t('backupSafetyHint')}</span>
            </div>

            {lastSafetyFile && (
              <div className={styles.armsoftSuccessBanner} style={{ marginBottom: '0.85rem' }}>
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                <span>
                  {t('backupSafetyCreated')} <strong>{lastSafetyFile}</strong>
                </span>
              </div>
            )}

            {errorMsg && (
              <div className={styles.errorText} style={{ marginBottom: '0.85rem' }}>
                {errorMsg}
              </div>
            )}

            <div className={styles.armsoftBodyScroll}>
              {loading && !data ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', color: '#7c645c' }}>
                  ...
                </div>
              ) : !data?.backups?.length ? (
                <div className={styles.importHelperText}>{t('backupEmpty')}</div>
              ) : (
                <div className={styles.armsoftDiffTableWrap} style={{ maxHeight: '340px', marginTop: 0 }}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th>{t('backupDateCol')}</th>
                        <th>{t('backupTypeCol')}</th>
                        <th>{t('backupSizeCol')}</th>
                        <th>{t('actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.backups.map((item) => {
                        const isConfirming = confirmingFile === item.filename;
                        const isRestoringThis = restoringFile === item.filename;

                        return (
                          <tr
                            key={item.filename}
                            className={isConfirming ? styles.confirmingRow : undefined}
                          >
                            <td>
                              <span className={styles.productNamePrimary}>
                                {new Date(item.createdAt).toLocaleString()}
                              </span>
                              <span className={styles.productMetaSub}>
                                {item.filename}
                              </span>
                            </td>
                            <td>{renderKindBadge(item.kind)}</td>
                            <td style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
                              {formatBytes(item.sizeBytes)}
                            </td>
                            <td>
                              <div className={styles.rowActions}>
                                {isConfirming ? (
                                  <div className={styles.inlineConfirmGroup}>
                                    <button
                                      type="button"
                                      className={styles.actionDangerSolidBtn}
                                      onClick={() => handleRestoreBackup(item.filename)}
                                      disabled={isBusy}
                                    >
                                      <Check size={14} />
                                      {isRestoringThis
                                        ? t('backupRestoring')
                                        : t('backupConfirmRestore')}
                                    </button>
                                    <button
                                      type="button"
                                      className={styles.actionCancelIconBtn}
                                      onClick={() => setConfirmingFile(null)}
                                      disabled={isBusy}
                                      aria-label={t('cancel')}
                                      title={t('cancel')}
                                    >
                                      <X size={14} />
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    <a
                                      href={`${API_URL}/api/admin/backups/${encodeURIComponent(item.filename)}/download`}
                                      className={styles.actionBtn}
                                      title={t('backupDownload')}
                                    >
                                      <Download size={14} />
                                    </a>
                                    <button
                                      type="button"
                                      className={styles.actionBtn}
                                      onClick={() => setConfirmingFile(item.filename)}
                                      disabled={isBusy}
                                    >
                                      <RotateCcw size={14} /> {t('backupRestoreBtn')}
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

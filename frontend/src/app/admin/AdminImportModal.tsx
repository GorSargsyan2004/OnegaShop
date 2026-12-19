'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FileSpreadsheet, UploadCloud, Download, X, Trash2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useAdminText, extractApiError } from './adminI18n';
import styles from './admin.module.css';

interface AdminImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const SAMPLE_CSV = [
  'Code,Name,Quantity,Category,Subcat1,Subcat2,Brand,New,Price,Description,Link to picture',
  '61163,"Օծանելիք KARL LAGERFELD Bois D\'AMBRE EDT 50մլ տղմ.",1,"Օծանելիք","Տղամարդու","","KARL LAGERFELD",false,14000,"Արոմատիկ-ամբրային. Բերգամոտ, դառը նարինջ, սալոր","https://images.kaina24.lt/1568/22/karl-lagerfeld-bois-d-ambre-edt-50-ml-1.jpg"',
  '61505,"Օծանելիք Ard Al Zaafaran AMIRAL EDP 100մլ",2,"Օծանելիք","Ունիվերսալ","","Ard Al Zaafaran",true,14000,"Թարմ, փայտային և կծու-արոմատիկ","https://orientaldream.b-cdn.net/5936-large_default/ard-al-zaafaran-amiral-edp-100ml.jpg"',
].join('\n');

export default function AdminImportModal({
  isOpen,
  onClose,
  onSuccess,
}: AdminImportModalProps) {
  const { lang } = useLanguage();
  const t = useAdminText(lang);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [upsertExisting, setUpsertExisting] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setSelectedFile(null);
      setErrorMsg(null);
      setIsDragging(false);
      return;
    }
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isUploading) onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, isUploading, onClose]);

  const validateAndSelect = (file: File) => {
    setErrorMsg(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.xlsx') && !lower.endsWith('.csv')) {
      setErrorMsg('Only .xlsx and .csv files are supported.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('File size must be 5 MB or less.');
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSelect(e.dataTransfer.files[0]);
    }
  };

  const handleDownloadTemplate = () => {
    // Prefix UTF-8 BOM so Excel renders Armenian & Cyrillic cleanly when opened
    const blob = new Blob(['\uFEFF' + SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ProductsRemsRetail-template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImport = async () => {
    if (!selectedFile || isUploading) return;
    setIsUploading(true);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const mode = upsertExisting ? 'upsert' : 'create_only';
      const res = await fetch(`${API_URL}/api/admin/import-products?mode=${mode}`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onSuccess(data.message || 'Products imported successfully!');
        onClose();
      } else {
        setErrorMsg(extractApiError(data, 'Failed to import spreadsheet.'));
      }
    } catch {
      setErrorMsg('Network error while importing spreadsheet.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="admin-import-overlay"
          className={styles.modalOverlay}
          style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: 0.2 }}
          onClick={() => !isUploading && onClose()}
        >
          <motion.div
            className={styles.importModal}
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
              disabled={isUploading}
              aria-label="Close"
            >
              <X size={16} />
            </button>

            <h3 className={styles.confirmTitle}>{t('importTitle')}</h3>
            <p className={styles.confirmMessage} style={{ marginBottom: '1rem' }}>
              {t('importSubtitle')}
            </p>

            <div
              className={`${styles.dropZone} ${isDragging ? styles.dragging : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              {selectedFile ? (
                <div className={styles.dropZoneContent}>
                  <FileSpreadsheet size={38} color="var(--salmon)" />
                  <strong style={{ color: 'var(--foreground)' }}>{selectedFile.name}</strong>
                  <span>{(selectedFile.size / 1024).toFixed(1)} KB</span>
                  <button
                    type="button"
                    className={styles.actionDangerBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                  >
                    <Trash2 size={14} /> {t('clear')}
                  </button>
                </div>
              ) : (
                <div className={styles.dropZoneContent}>
                  <UploadCloud size={40} color="var(--salmon)" />
                  <p>{t('importDrop')}</p>
                </div>
              )}

              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                accept=".xlsx,.csv"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    validateAndSelect(e.target.files[0]);
                  }
                }}
              />
            </div>

            <div className={styles.importHelperText}>{t('importColumns')}</div>

            <label
              className={styles.toggleSwitchRow}
              style={{ marginBottom: '1.1rem' }}
            >
              <input
                type="checkbox"
                checked={upsertExisting}
                onChange={(e) => setUpsertExisting(e.target.checked)}
                disabled={isUploading}
              />
              <span>{t('importUpsert')}</span>
            </label>

            {errorMsg && (
              <div className={styles.errorText} style={{ marginBottom: '1rem' }}>
                {errorMsg}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}
            >
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={handleDownloadTemplate}
                disabled={isUploading}
              >
                <Download size={15} /> {t('downloadTemplate')}
              </button>

              <div style={{ display: 'flex', gap: '0.55rem' }}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={onClose}
                  disabled={isUploading}
                >
                  {t('cancel')}
                </button>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={handleImport}
                  disabled={!selectedFile || isUploading}
                >
                  {isUploading ? t('importing') : t('importNow')}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

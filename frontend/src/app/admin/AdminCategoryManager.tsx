'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FolderTree,
  Award,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Search,
  Check,
  X,
  Save,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useCategories } from '@/context/CategoriesContext';
import { normalizeLang } from '@/utils/categoryTranslations';
import { useAdminText, extractApiError } from './adminI18n';
import styles from './admin.module.css';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

interface LocalizedName {
  en: string;
  ru: string;
  arm: string;
}

interface AdminCategoryNode {
  id: string;
  parentId: string | null;
  name: LocalizedName;
  sortOrder: number;
  isVisible: boolean;
  productCount: number;
  subcategories: AdminCategoryNode[];
}

interface AdminBrandGroup {
  id: string;
  name: LocalizedName;
  sortOrder: number;
  isVisible: boolean;
}

interface CatalogBrandItem {
  brandName: string;
  productCount: number;
  inStockCount: number;
  isVisible: boolean;
  groupId: string | null;
  sortOrder: number;
}

export default function AdminCategoryManager({
  onNotify,
}: {
  onNotify?: (message: string, type: 'success' | 'error') => void;
}) {
  const { lang } = useLanguage();
  const { refreshCategories } = useCategories();
  const safeLang = normalizeLang(lang);
  const t = useAdminText(lang);

  const [subTab, setSubTab] = useState<'tree' | 'brands'>('tree');
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<AdminCategoryNode[]>([]);
  const [brandGroups, setBrandGroups] = useState<AdminBrandGroup[]>([]);
  const [catalogBrands, setCatalogBrands] = useState<CatalogBrandItem[]>([]);

  // Category tree UI state
  const [treeSearch, setTreeSearch] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add / Edit Category form state
  const [formOpen, setFormOpen] = useState(false);
  const [editingNode, setEditingNode] = useState<AdminCategoryNode | null>(null);
  const [parentTarget, setParentTarget] = useState<{ id: string; label: string } | null>(null);
  const [nameEn, setNameEn] = useState('');
  const [nameRu, setNameRu] = useState('');
  const [nameArm, setNameArm] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [isVisibleInput, setIsVisibleInput] = useState(true);
  const [savingForm, setSavingForm] = useState(false);

  // Brands menu UI state
  const [brandSearch, setBrandSearch] = useState('');
  const [brandsDirty, setBrandsDirty] = useState(false);
  const [savingBrands, setSavingBrands] = useState(false);

  // Brand group form state
  const [groupFormOpen, setGroupFormOpen] = useState(false);
  const [groupEn, setGroupEn] = useState('');
  const [groupRu, setGroupRu] = useState('');
  const [groupArm, setGroupArm] = useState('');
  const [savingGroup, setSavingGroup] = useState(false);

  const fetchAdminTaxonomy = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/categories`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        const tree: AdminCategoryNode[] = Array.isArray(data?.categories) ? data.categories : [];
        setCategories(tree);
        setBrandGroups(Array.isArray(data?.brandGroups) ? data.brandGroups : []);
        setCatalogBrands(Array.isArray(data?.catalogBrands) ? data.catalogBrands : []);
        setBrandsDirty(false);
        // Auto-expand top-level categories that have products on first load
        setExpanded((prev) => {
          if (Object.keys(prev).length > 0) return prev;
          const initial: Record<string, boolean> = {};
          for (const root of tree) {
            if (root.productCount > 0) initial[root.id] = true;
          }
          return initial;
        });
      }
    } catch {
      onNotify?.('Failed to load categories.', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    fetchAdminTaxonomy();
  }, [fetchAdminTaxonomy]);

  const syncStorefrontAndReload = async () => {
    await Promise.all([fetchAdminTaxonomy(), refreshCategories()]);
  };

  // --- Category Form Handlers ---
  const openAddCategory = (parent?: { id: string; label: string }) => {
    setEditingNode(null);
    setParentTarget(parent || null);
    setNameEn('');
    setNameRu('');
    setNameArm('');
    setCustomSlug('');
    setIsVisibleInput(true);
    setFormOpen(true);
  };

  const openEditCategory = (node: AdminCategoryNode) => {
    setEditingNode(node);
    setParentTarget(null);
    setNameEn(node.name.en || '');
    setNameRu(node.name.ru || '');
    setNameArm(node.name.arm || '');
    setCustomSlug(node.id);
    setIsVisibleInput(node.isVisible);
    setFormOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() || savingForm) return;
    setSavingForm(true);
    try {
      const isEdit = Boolean(editingNode);
      const url = isEdit
        ? `${API_URL}/api/admin/categories/${encodeURIComponent(editingNode!.id)}`
        : `${API_URL}/api/admin/categories`;
      const method = isEdit ? 'PATCH' : 'POST';

      const body: Record<string, any> = {
        name: {
          en: nameEn.trim(),
          ru: nameRu.trim() || nameEn.trim(),
          arm: nameArm.trim() || nameEn.trim(),
        },
        isVisible: isVisibleInput,
      };
      if (!isEdit) {
        if (parentTarget?.id) body.parentId = parentTarget.id;
        if (customSlug.trim()) body.id = customSlug.trim();
      }

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify?.(isEdit ? t('catUpdated') : t('catSaved'), 'success');
        setFormOpen(false);
        setEditingNode(null);
        if (parentTarget?.id) {
          setExpanded((prev) => ({ ...prev, [parentTarget.id]: true }));
        }
        await syncStorefrontAndReload();
      } else {
        onNotify?.(extractApiError(payload, 'Failed to save category.'), 'error');
      }
    } catch {
      onNotify?.('Network error while saving category.', 'error');
    } finally {
      setSavingForm(false);
    }
  };

  const handleToggleVisibility = async (node: AdminCategoryNode) => {
    if (busyId) return;
    setBusyId(node.id);
    try {
      const res = await fetch(`${API_URL}/api/admin/categories/${encodeURIComponent(node.id)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVisible: !node.isVisible }),
      });
      if (res.ok) {
        onNotify?.(t('catVisibilityUpdated'), 'success');
        await syncStorefrontAndReload();
      } else {
        const err = await res.json().catch(() => ({}));
        onNotify?.(extractApiError(err, 'Failed to update visibility.'), 'error');
      }
    } catch {
      onNotify?.('Failed to update visibility.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveSibling = async (siblings: AdminCategoryNode[], index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= siblings.length || busyId) return;

    const reordered = [...siblings];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    setBusyId(moved.id);
    try {
      const res = await fetch(`${API_URL}/api/admin/categories/reorder`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: reordered.map((n) => n.id) }),
      });
      if (res.ok) {
        onNotify?.(t('catReordered'), 'success');
        await syncStorefrontAndReload();
      }
    } catch {
      onNotify?.('Failed to reorder categories.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (busyId) return;
    setBusyId(id);
    try {
      const res = await fetch(`${API_URL}/api/admin/categories/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify?.(t('catDeleted'), 'success');
        setConfirmDeleteId(null);
        await syncStorefrontAndReload();
      } else {
        onNotify?.(extractApiError(payload, 'Cannot delete category.'), 'error');
        setConfirmDeleteId(null);
      }
    } catch {
      onNotify?.('Network error while deleting category.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  // --- Brands Picker Handlers ---
  const toggleBrandVisible = (brandName: string) => {
    setCatalogBrands((prev) =>
      prev.map((b) =>
        b.brandName === brandName ? { ...b, isVisible: !b.isVisible } : b,
      ),
    );
    setBrandsDirty(true);
  };

  const updateBrandGroup = (brandName: string, groupId: string | null) => {
    setCatalogBrands((prev) =>
      prev.map((b) =>
        b.brandName === brandName ? { ...b, groupId: groupId || null } : b,
      ),
    );
    setBrandsDirty(true);
  };

  const moveBrand = (brandName: string, delta: -1 | 1) => {
    setCatalogBrands((prev) => {
      const idx = prev.findIndex((b) => b.brandName === brandName);
      const nextIdx = idx + delta;
      if (idx === -1 || nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy.map((b, i) => ({ ...b, sortOrder: i }));
    });
    setBrandsDirty(true);
  };

  const handleBulkBrandSelect = (mode: 'in_stock' | 'all' | 'none') => {
    setCatalogBrands((prev) =>
      prev.map((b) => ({
        ...b,
        isVisible:
          mode === 'all' ? true : mode === 'none' ? false : b.inStockCount > 0,
      })),
    );
    setBrandsDirty(true);
  };

  const handleSaveBrands = async () => {
    if (savingBrands) return;
    setSavingBrands(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/categories/brands`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entries: catalogBrands.map((b, idx) => ({
            brandName: b.brandName,
            groupId: b.groupId,
            sortOrder: idx,
            isVisible: b.isVisible,
          })),
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify?.(t('brandsSaved'), 'success');
        await syncStorefrontAndReload();
      } else {
        onNotify?.(extractApiError(payload, 'Failed to save brands menu.'), 'error');
      }
    } catch {
      onNotify?.('Network error while saving brands menu.', 'error');
    } finally {
      setSavingBrands(false);
    }
  };

  const handleCreateBrandGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupEn.trim() || savingGroup) return;
    setSavingGroup(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/categories/brand-groups`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: {
            en: groupEn.trim(),
            ru: groupRu.trim() || groupEn.trim(),
            arm: groupArm.trim() || groupEn.trim(),
          },
          isVisible: true,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify?.(t('brandsGroupSaved'), 'success');
        setGroupEn('');
        setGroupRu('');
        setGroupArm('');
        setGroupFormOpen(false);
        await syncStorefrontAndReload();
      } else {
        onNotify?.(extractApiError(payload, 'Failed to create group.'), 'error');
      }
    } catch {
      onNotify?.('Failed to create brand group.', 'error');
    } finally {
      setSavingGroup(false);
    }
  };

  const handleDeleteBrandGroup = async (groupId: string) => {
    try {
      const res = await fetch(
        `${API_URL}/api/admin/categories/brand-groups/${encodeURIComponent(groupId)}`,
        { method: 'DELETE', credentials: 'include' },
      );
      if (res.ok) {
        onNotify?.(t('brandsGroupDeleted'), 'success');
        await syncStorefrontAndReload();
      }
    } catch {
      onNotify?.('Failed to delete brand group.', 'error');
    }
  };

  // Filtered tree search
  const filteredTree = useMemo(() => {
    const q = treeSearch.trim().toLowerCase();
    if (!q) return categories;
    const matchNode = (node: AdminCategoryNode): AdminCategoryNode | null => {
      const selfMatches =
        node.id.toLowerCase().includes(q) ||
        node.name.en.toLowerCase().includes(q) ||
        node.name.ru.toLowerCase().includes(q) ||
        node.name.arm.toLowerCase().includes(q);
      const matchedChildren = node.subcategories
        .map(matchNode)
        .filter(Boolean) as AdminCategoryNode[];
      if (selfMatches || matchedChildren.length > 0) {
        return { ...node, subcategories: selfMatches ? node.subcategories : matchedChildren };
      }
      return null;
    };
    return categories.map(matchNode).filter(Boolean) as AdminCategoryNode[];
  }, [categories, treeSearch]);

  const filteredBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    if (!q) return catalogBrands;
    return catalogBrands.filter((b) => b.brandName.toLowerCase().includes(q));
  }, [catalogBrands, brandSearch]);

  const visibleBrandCount = catalogBrands.filter((b) => b.isVisible).length;

  const renderTreeRows = (nodes: AdminCategoryNode[], depth: number) => {
    return nodes.map((node, idx) => {
      const hasKids = node.subcategories.length > 0;
      const isOpen = Boolean(treeSearch.trim()) || Boolean(expanded[node.id]);
      const displayName = node.name[safeLang] || node.name.en;
      const isConfirming = confirmDeleteId === node.id;
      const isRowBusy = busyId === node.id;

      return (
        <React.Fragment key={node.id}>
          <div
            className={`${styles.catTreeRow} ${!node.isVisible ? styles.catTreeRowHidden : ''} ${
              isConfirming ? styles.confirmingRow : ''
            }`}
            style={{ paddingLeft: `${0.85 + depth * 1.45}rem` }}
          >
            <div className={styles.catTreeLeft}>
              {hasKids ? (
                <button
                  type="button"
                  className={styles.catExpandBtn}
                  onClick={() =>
                    setExpanded((prev) => ({ ...prev, [node.id]: !prev[node.id] }))
                  }
                  aria-label="Toggle children"
                >
                  {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                </button>
              ) : (
                <span className={styles.catExpandSpacer} />
              )}

              <div className={styles.catNameGroup}>
                <span className={styles.productNamePrimary}>
                  {displayName}
                  <span className={styles.catSlugTag}>#{node.id}</span>
                </span>
                <span className={styles.productMetaSub}>
                  EN: {node.name.en} · RU: {node.name.ru} · ARM: {node.name.arm}
                </span>
              </div>
            </div>

            <div className={styles.catTreeRight}>
              <span
                className={`${styles.catCountBadge} ${
                  node.productCount > 0 ? styles.catCountBadgeActive : ''
                }`}
              >
                {node.productCount} {t('catProductsCount')}
              </span>

              <div className={styles.catOrderBtns}>
                <button
                  type="button"
                  className={styles.stockStepBtn}
                  onClick={() => handleMoveSibling(nodes, idx, -1)}
                  disabled={idx === 0 || isRowBusy}
                  title="Move up"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  className={styles.stockStepBtn}
                  onClick={() => handleMoveSibling(nodes, idx, 1)}
                  disabled={idx === nodes.length - 1 || isRowBusy}
                  title="Move down"
                >
                  <ArrowDown size={13} />
                </button>
              </div>

              <button
                type="button"
                className={`${styles.statusToggleBtn} ${
                  node.isVisible ? styles.statusActive : styles.statusInactive
                }`}
                onClick={() => handleToggleVisibility(node)}
                disabled={isRowBusy}
                title={node.isVisible ? t('catVisible') : t('catHidden')}
              >
                {node.isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>

              {depth < 2 && (
                <button
                  type="button"
                  className={styles.actionBtn}
                  onClick={() => openAddCategory({ id: node.id, label: displayName })}
                  disabled={isRowBusy}
                >
                  <Plus size={13} /> {t('catAddSub')}
                </button>
              )}

              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => openEditCategory(node)}
                disabled={isRowBusy}
                title={t('edit')}
              >
                <Edit2 size={13} />
              </button>

              {isConfirming ? (
                <div className={styles.inlineConfirmGroup}>
                  <button
                    type="button"
                    className={styles.actionDangerSolidBtn}
                    onClick={() => handleDeleteCategory(node.id)}
                    disabled={isRowBusy}
                  >
                    <Check size={13} /> {t('confirmAction')}
                  </button>
                  <button
                    type="button"
                    className={styles.actionCancelIconBtn}
                    onClick={() => setConfirmDeleteId(null)}
                  >
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className={styles.actionDangerBtn}
                  onClick={() => setConfirmDeleteId(node.id)}
                  disabled={isRowBusy}
                  title={t('delete')}
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>

          {hasKids && isOpen && renderTreeRows(node.subcategories, depth + 1)}
        </React.Fragment>
      );
    });
  };

  if (loading && categories.length === 0) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#7c645c' }}>...</div>
    );
  }

  return (
    <div>
      <div className={styles.sectionToolbar}>
        <h2 className={styles.sectionHeading}>{t('categoriesHeading')}</h2>
        <div className={styles.armsoftSubTabs} style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`${styles.armsoftSubTab} ${
              subTab === 'tree' ? styles.armsoftSubTabActive : ''
            }`}
            onClick={() => setSubTab('tree')}
          >
            <FolderTree size={14} /> {t('catSubTabTree')}
          </button>
          <button
            type="button"
            className={`${styles.armsoftSubTab} ${
              subTab === 'brands' ? styles.armsoftSubTabActive : ''
            }`}
            onClick={() => setSubTab('brands')}
          >
            <Award size={14} /> {t('catSubTabBrands')} ({visibleBrandCount})
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: CATEGORIES & SUBCATEGORIES TREE */}
      {subTab === 'tree' && (
        <div>
          <div className={styles.filterRow} style={{ justifyContent: 'space-between' }}>
            <div className={styles.searchWrap}>
              <Search size={16} />
              <input
                type="text"
                placeholder={t('catSearchPlaceholder')}
                value={treeSearch}
                onChange={(e) => setTreeSearch(e.target.value)}
              />
            </div>

            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => openAddCategory()}
            >
              <Plus size={15} /> {t('catAddRoot')}
            </button>
          </div>

          {formOpen && (
            <form onSubmit={handleSaveCategory} className={styles.subGlassPanel}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1rem',
                }}
              >
                <h3 className={styles.sectionHeading} style={{ fontSize: '1.15rem' }}>
                  {editingNode
                    ? `${t('catEditTitle')} (#${editingNode.id})`
                    : parentTarget
                      ? `${t('catAddSub')} → ${parentTarget.label}`
                      : t('catAddRoot')}
                </h3>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => setFormOpen(false)}
                >
                  <X size={14} /> {t('cancel')}
                </button>
              </div>

              <div className={styles.catFormThreeCol}>
                <div className={styles.formGroup}>
                  <label>English *</label>
                  <input
                    type="text"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    placeholder="e.g. Gift Sets"
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Русский</label>
                  <input
                    type="text"
                    value={nameRu}
                    onChange={(e) => setNameRu(e.target.value)}
                    placeholder="Подарочные наборы"
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Հայերեն</label>
                  <input
                    type="text"
                    value={nameArm}
                    onChange={(e) => setNameArm(e.target.value)}
                    placeholder="Նվերների հավաքածուներ"
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.85rem',
                  marginTop: '0.85rem',
                }}
              >
                {!editingNode ? (
                  <div className={styles.formGroup} style={{ minWidth: '220px', flex: 1 }}>
                    <label>{t('catSlugOptional')}</label>
                    <input
                      type="text"
                      value={customSlug}
                      onChange={(e) => setCustomSlug(e.target.value)}
                      placeholder="gift_sets"
                    />
                  </div>
                ) : (
                  <div />
                )}

                <label className={styles.toggleSwitchRow}>
                  <input
                    type="checkbox"
                    checked={isVisibleInput}
                    onChange={(e) => setIsVisibleInput(e.target.checked)}
                  />
                  <span>{t('catVisible')}</span>
                </label>

                <button type="submit" className={styles.primaryBtn} disabled={savingForm}>
                  <Save size={15} />
                  {savingForm ? t('saving') : t('confirmAction')}
                </button>
              </div>
            </form>
          )}

          <div className={styles.catTreeBox}>
            {filteredTree.length === 0 ? (
              <div className={styles.emptyCell}>{t('catNoCategories')}</div>
            ) : (
              renderTreeRows(filteredTree, 0)
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: SMART BRANDS MENU PICKER */}
      {subTab === 'brands' && (
        <div>
          <div className={styles.importHelperText} style={{ marginTop: 0 }}>
            {t('brandsHint')}
          </div>

          <div className={styles.filterRow} style={{ justifyContent: 'space-between' }}>
            <div className={styles.searchWrap}>
              <Search size={16} />
              <input
                type="text"
                placeholder={t('brandsSearchPlaceholder')}
                value={brandSearch}
                onChange={(e) => setBrandSearch(e.target.value)}
              />
            </div>

            <div className={styles.toolbarActions}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => handleBulkBrandSelect('in_stock')}
              >
                {t('brandsSelectInStock')}
              </button>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => handleBulkBrandSelect('all')}
              >
                {t('brandsSelectAll')}
              </button>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => handleBulkBrandSelect('none')}
              >
                {t('brandsClearAll')}
              </button>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={handleSaveBrands}
                disabled={savingBrands || !brandsDirty}
              >
                <Save size={15} />
                {savingBrands ? t('brandsSaving') : t('brandsSaveBtn')}
              </button>
            </div>
          </div>

          {filteredBrands.length === 0 ? (
            <div className={styles.importHelperText}>{t('brandsEmpty')}</div>
          ) : (
            <div className={styles.tableContainer} style={{ marginBottom: '1.35rem' }}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th style={{ width: 52 }}>{t('catVisible')}</th>
                    <th>{t('brand')}</th>
                    <th>{t('kpiProducts')}</th>
                    <th>{t('brandsGroupCol')}</th>
                    <th style={{ width: 96 }}>{t('actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBrands.map((b, idx) => (
                    <tr key={b.brandName}>
                      <td>
                        <input
                          type="checkbox"
                          checked={b.isVisible}
                          onChange={() => toggleBrandVisible(b.brandName)}
                          style={{ width: 17, height: 17, accentColor: 'var(--salmon)', cursor: 'pointer' }}
                        />
                      </td>
                      <td>
                        <span className={styles.productNamePrimary}>{b.brandName}</span>
                      </td>
                      <td>
                        <span className={styles.catCountBadge}>
                          {b.productCount} {t('catProductsCount')} · {b.inStockCount} {t('catInStock')}
                        </span>
                      </td>
                      <td>
                        <select
                          className={styles.filterSelect}
                          value={b.groupId || ''}
                          onChange={(e) => updateBrandGroup(b.brandName, e.target.value || null)}
                          disabled={!b.isVisible}
                        >
                          <option value="">{t('brandsUngrouped')}</option>
                          {brandGroups.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name[safeLang] || g.name.en}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div className={styles.catOrderBtns}>
                          <button
                            type="button"
                            className={styles.stockStepBtn}
                            onClick={() => moveBrand(b.brandName, -1)}
                            disabled={idx === 0 || Boolean(brandSearch.trim())}
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            className={styles.stockStepBtn}
                            onClick={() => moveBrand(b.brandName, 1)}
                            disabled={idx === filteredBrands.length - 1 || Boolean(brandSearch.trim())}
                          >
                            <ArrowDown size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Optional Brand Tiers / Groups Manager */}
          <div className={styles.subGlassPanel} style={{ marginBottom: 0 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '0.8rem',
                flexWrap: 'wrap',
                gap: '0.6rem',
              }}
            >
              <strong style={{ color: 'var(--foreground)', fontSize: '0.95rem' }}>
                {t('brandsGroupsTitle')}
              </strong>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => setGroupFormOpen((prev) => !prev)}
              >
                <Plus size={14} /> {t('brandsAddGroup')}
              </button>
            </div>

            {groupFormOpen && (
              <form onSubmit={handleCreateBrandGroup} style={{ marginBottom: '0.9rem' }}>
                <div className={styles.catFormThreeCol}>
                  <div className={styles.formGroup}>
                    <label>English *</label>
                    <input
                      type="text"
                      value={groupEn}
                      onChange={(e) => setGroupEn(e.target.value)}
                      placeholder="e.g. Niche Perfumes"
                      required
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Русский</label>
                    <input
                      type="text"
                      value={groupRu}
                      onChange={(e) => setGroupRu(e.target.value)}
                      placeholder="Нишевые"
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Հայերեն</label>
                    <input
                      type="text"
                      value={groupArm}
                      onChange={(e) => setGroupArm(e.target.value)}
                      placeholder="Նիշային"
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.6rem', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => setGroupFormOpen(false)}
                  >
                    {t('cancel')}
                  </button>
                  <button type="submit" className={styles.primaryBtn} disabled={savingGroup}>
                    {savingGroup ? t('saving') : t('brandsAddGroup')}
                  </button>
                </div>
              </form>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
              {brandGroups.map((g) => (
                <div key={g.id} className={styles.brandGroupChip}>
                  <span>{g.name[safeLang] || g.name.en}</span>
                  <button
                    type="button"
                    className={styles.actionCancelIconBtn}
                    onClick={() => handleDeleteBrandGroup(g.id)}
                    title={t('delete')}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

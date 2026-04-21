'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { getAssets, createCharacter, updateCharacter, deleteAsset, uploadFile } from '@/lib/api/assets';
import type { Asset, AssetType } from '@/lib/types';

const TYPE_CONFIG: Record<string, { label: string; apiType: AssetType; searchPlaceholder: string; createLabel: string; namePlaceholder: string; descPlaceholder: string; emptyTitle: string }> = {
  character: { label: '人物管理', apiType: 'character', searchPlaceholder: '搜索人物...', createLabel: '新建人物', namePlaceholder: '输入人物名称', descPlaceholder: '输入人物描述（可选）', emptyTitle: '创建第一个人物，开始你的创作之旅' },
  costume: { label: '服装管理', apiType: 'costume', searchPlaceholder: '搜索服装...', createLabel: '新建服装', namePlaceholder: '输入服装名称', descPlaceholder: '输入服装描述（可选）', emptyTitle: '创建第一件服装，开始你的创作之旅' },
  scene: { label: '场景管理', apiType: 'scene', searchPlaceholder: '搜索场景...', createLabel: '新建场景', namePlaceholder: '输入场景名称', descPlaceholder: '输入场景描述（可选）', emptyTitle: '创建第一个场景，开始你的创作之旅' },
  prop: { label: '道具管理', apiType: 'prop', searchPlaceholder: '搜索道具...', createLabel: '新建道具', namePlaceholder: '输入道具名称', descPlaceholder: '输入道具描述（可选）', emptyTitle: '创建第一个道具，开始你的创作之旅' },
};

interface PageProps {
  type?: string;
}

export default function CharactersPage({ type = 'character' }: PageProps) {
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.character;
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formFile, setFormFile] = useState<File | null>(null);
  const [formPreview, setFormPreview] = useState<string | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getAssets(config.apiType, {
        page: 1,
        page_size: 50,
        search: search || undefined,
      });
      // Transform backend data to match frontend Asset type
      const transformed: Asset[] = response.items.map((item: any) => ({
        id: item.id,
        name: item.name,
        type: 'character' as const,
        description: item.description || '',
        thumbnail_url: item.thumbnail_url || '',
        file_url: item.reference_images || '',
        tags: typeof item.style_tags === 'string'
          ? (() => { try { return JSON.parse(item.style_tags); } catch { return []; } })()
          : Array.isArray(item.style_tags) ? item.style_tags : [],
        metadata: {},
        user_id: item.user_id || '',
        created_at: item.created_at || '',
        updated_at: item.updated_at || '',
      }));
      setAssets(transformed);
    } catch (error) {
      console.error('获取人物列表失败:', error);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  const resetForm = () => {
    setFormName('');
    setFormDescription('');
    setFormTags('');
    setFormFile(null);
    setFormPreview(null);
    setEditingAsset(null);
  };

  const handleOpenCreate = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const handleOpenEdit = (asset: Asset) => {
    setEditingAsset(asset);
    setFormName(asset.name);
    setFormDescription(asset.description || '');
    setFormTags(asset.tags.join(', '));
    setFormFile(null);
    setFormPreview(asset.thumbnail_url || null);
    setShowCreateModal(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormFile(file);
      setFormPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async () => {
    if (!formName.trim()) return;
    setFormSubmitting(true);
    try {
      const tags = formTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      // Upload file if exists
      let thumbnailUrl = editingAsset?.thumbnail_url || '';
      if (formFile) {
        const uploadResult = await uploadFile(formFile);
        thumbnailUrl = uploadResult.thumbnail_url || uploadResult.url;
      }

      if (editingAsset) {
        const updated = await updateCharacter(editingAsset.id, {
          name: formName,
          description: formDescription || '',
          style_tags: tags,
          thumbnail_url: thumbnailUrl,
        });
        const transformedUpdated: Asset = {
          id: updated.id,
          name: updated.name,
          type: config.apiType,
          description: updated.description || '',
          thumbnail_url: (updated as any).thumbnail_url || thumbnailUrl,
          tags: tags,
          metadata: {},
          user_id: (updated as any).user_id || '',
          created_at: (updated as any).created_at || '',
          updated_at: (updated as any).updated_at || '',
        };
        setAssets((prev) =>
          prev.map((a) => (a.id === transformedUpdated.id ? transformedUpdated : a))
        );
      } else {
        const created = await createCharacter({
          name: formName,
          description: formDescription || '',
          style_tags: tags,
          thumbnail_url: thumbnailUrl,
        });
        const transformedCreated: Asset = {
          id: created.id,
          name: created.name,
          type: config.apiType,
          description: created.description || '',
          thumbnail_url: (created as any).thumbnail_url || thumbnailUrl,
          tags: tags,
          metadata: {},
          user_id: (created as any).user_id || '',
          created_at: (created as any).created_at || '',
          updated_at: (created as any).updated_at || '',
        };
        setAssets((prev) => [transformedCreated, ...prev]);
      }
      setShowCreateModal(false);
      resetForm();
    } catch (error) {
      console.error('保存人物失败:', error);
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deleteConfirmId === id) {
      try {
        await deleteAsset('character', id);
        setAssets((prev) => prev.filter((a) => a.id !== id));
        setDeleteConfirmId(null);
      } catch (error) {
        console.error('删除人物失败:', error);
      }
    } else {
      setDeleteConfirmId(id);
      setTimeout(() => setDeleteConfirmId(null), 3000);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: '#000000' }}>
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-10">
          <p
            style={{
              fontSize: '11px',
              fontWeight: 500,
              letterSpacing: '0.12em',
              color: '#767d88',
              marginBottom: '8px',
            }}
          >
            CHARACTERS
          </p>
          <h1
            style={{
              fontSize: '36px',
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              color: '#ffffff',
            }}
          >
            {config.label}
          </h1>
        </div>

        {/* Top Bar: Search + Create Button */}
        <div
          className="flex flex-col sm:flex-row gap-3 mb-8"
          style={{
            alignItems: 'center',
          }}
        >
          <div
            style={{
              flex: 1,
              maxWidth: '400px',
              position: 'relative',
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#7d848e"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
              }}
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder={config.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px 10px 36px',
                background: '#030303',
                border: '1px solid #27272a',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '14px',
                outline: 'none',
              }}
            />
          </div>
          <button
            onClick={handleOpenCreate}
            style={{
              padding: '10px 20px',
              background: '#ffffff',
              color: '#000000',
              border: 'none',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'background 0.15s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap',
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            {config.createLabel}
          </button>
        </div>

        {/* Character Grid */}
        {loading ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '60px 0',
            }}
          >
            <svg
              className="animate-spin"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle cx="12" cy="12" r="10" stroke="#7d848e" strokeWidth="2" opacity="0.25" />
              <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="#7d848e" opacity="0.75" />
            </svg>
          </div>
        ) : assets.length === 0 ? (
          /* Empty State */
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '80px 0',
            }}
          >
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#7d848e"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ marginBottom: '16px' }}
            >
              <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <p style={{ fontSize: '15px', color: '#a7a7a7', marginBottom: '8px' }}>
              暂无人物
            </p>
            <p style={{ fontSize: '13px', color: '#7d848e', marginBottom: '20px' }}>
              {config.emptyTitle}
            </p>
            <button
              onClick={handleOpenCreate}
              style={{
                padding: '10px 20px',
                background: '#ffffff',
                color: '#000000',
                border: 'none',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {config.emptyTitle.split('，')[0]}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {assets.map((asset) => (
              <div
                key={asset.id}
                style={{
                  background: '#1a1a1a',
                  border: '1px solid #27272a',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  transition: 'border-color 0.15s ease',
                }}
              >
                {/* Thumbnail */}
                <div
                  style={{
                    aspectRatio: '1 / 1',
                    background: '#030303',
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  {asset.thumbnail_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={asset.thumbnail_url}
                      alt={asset.name}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: '100%',
                      }}
                    >
                      <svg
                        width="32"
                        height="32"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#7d848e"
                        strokeWidth="1.5"
                      >
                        <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                  )}
                  {/* Card Actions */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      display: 'flex',
                      gap: '4px',
                      opacity: 0,
                      transition: 'opacity 0.15s ease',
                    }}
                    className="group-hover:opacity-100"
                    onMouseEnter={(e) => {
                      e.currentTarget.style.opacity = '1';
                    }}
                  >
                    <button
                      onClick={() => handleOpenEdit(asset)}
                      style={{
                        width: '28px',
                        height: '28px',
                        background: '#1a1a1a',
                        border: '1px solid #27272a',
                        borderRadius: '4px',
                        color: '#a7a7a7',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleDelete(asset.id)}
                      style={{
                        width: '28px',
                        height: '28px',
                        background: '#1a1a1a',
                        border: '1px solid #27272a',
                        borderRadius: '4px',
                        color: '#a7a7a7',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                      </svg>
                    </button>
                  </div>
                </div>
                {/* Card Info */}
                <div style={{ padding: '12px 14px' }}>
                  <p
                    style={{
                      fontSize: '14px',
                      fontWeight: 500,
                      color: '#ffffff',
                      marginBottom: '4px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {asset.name}
                  </p>
                  {asset.description && (
                    <p
                      style={{
                        fontSize: '12px',
                        color: '#7d848e',
                        marginBottom: '8px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {asset.description}
                    </p>
                  )}
                  {asset.tags.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {asset.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          style={{
                            fontSize: '11px',
                            color: '#7d848e',
                            background: '#030303',
                            border: '1px solid #27272a',
                            borderRadius: '4px',
                            padding: '2px 6px',
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                      {asset.tags.length > 3 && (
                        <span style={{ fontSize: '11px', color: '#7d848e' }}>
                          +{asset.tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create/Edit Modal */}
        {showCreateModal && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 50,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0,0,0,0.7)',
                backdropFilter: 'blur(4px)',
              }}
              onClick={() => {
                setShowCreateModal(false);
                resetForm();
              }}
            />
            <div
              style={{
                position: 'relative',
                background: '#1a1a1a',
                border: '1px solid #27272a',
                borderRadius: '12px',
                padding: '24px',
                maxWidth: '480px',
                width: '100%',
                maxHeight: '90vh',
                overflow: 'auto',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '20px',
                }}
              >
                <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#ffffff' }}>
                  {editingAsset ? `编辑${config.label.replace('管理', '')}` : config.createLabel}
                </h2>
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    resetForm();
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#7d848e',
                    cursor: 'pointer',
                    padding: '4px',
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Image Upload */}
              <div style={{ marginBottom: '16px' }}>
                <p style={{ fontSize: '13px', fontWeight: 500, color: '#a7a7a7', marginBottom: '8px' }}>
                  人物图片
                </p>
                {formPreview ? (
                  <div
                    style={{
                      aspectRatio: '1 / 1',
                      position: 'relative',
                      background: '#030303',
                      border: '1px solid #27272a',
                      borderRadius: '8px',
                      overflow: 'hidden',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={formPreview}
                      alt="预览"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                      }}
                    />
                    <button
                      onClick={() => {
                        setFormFile(null);
                        setFormPreview(editingAsset ? editingAsset.thumbnail_url || null : null);
                      }}
                      style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        width: '24px',
                        height: '24px',
                        background: '#1a1a1a',
                        border: '1px solid #27272a',
                        borderRadius: '4px',
                        color: '#a7a7a7',
                        cursor: 'pointer',
                        fontSize: '12px',
                      }}
                    >
                      x
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      aspectRatio: '1 / 1',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: '#030303',
                      border: '1px solid #27272a',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'border-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#404040';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#27272a';
                    }}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#7d848e" strokeWidth="1.5">
                      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    <p style={{ fontSize: '11px', color: '#7d848e', marginTop: '4px' }}>上传图片</p>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
              </div>

              {/* Name */}
              <div style={{ marginBottom: '16px' }}>
                <p style={{ fontSize: '13px', fontWeight: 500, color: '#a7a7a7', marginBottom: '8px' }}>
                  名称
                </p>
                <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder={config.namePlaceholder}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  background: '#030303',
                  border: '1px solid #27272a',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
              </div>

              {/* Description */}
              <div style={{ marginBottom: '16px' }}>
                <p style={{ fontSize: '13px', fontWeight: 500, color: '#a7a7a7', marginBottom: '8px' }}>
                  描述
                </p>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder={config.descPlaceholder}
                  rows={3}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    background: '#030303',
                    border: '1px solid #27272a',
                    borderRadius: '6px',
                    color: '#ffffff',
                    fontSize: '14px',
                    outline: 'none',
                    resize: 'vertical',
                  }}
                />
              </div>

              {/* Tags */}
              <div style={{ marginBottom: '24px' }}>
                <p style={{ fontSize: '13px', fontWeight: 500, color: '#a7a7a7', marginBottom: '8px' }}>
                  标签
                </p>
                <input
                  type="text"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  placeholder="用逗号分隔标签，如：女性, 古风, 写实"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    background: '#030303',
                    border: '1px solid #27272a',
                    borderRadius: '6px',
                    color: '#ffffff',
                    fontSize: '14px',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Submit */}
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    resetForm();
                  }}
                  style={{
                    padding: '10px 20px',
                    background: 'transparent',
                    border: '1px solid #27272a',
                    borderRadius: '6px',
                    color: '#a7a7a7',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  取消
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!formName.trim() || formSubmitting}
                  style={{
                    padding: '10px 20px',
                    background: !formName.trim() || formSubmitting ? '#333333' : '#ffffff',
                    color: '#000000',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: !formName.trim() || formSubmitting ? 'not-allowed' : 'pointer',
                  }}
                >
                  {formSubmitting ? '保存中...' : '保存'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

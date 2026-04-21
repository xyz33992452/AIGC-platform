'use client';

import { useState } from 'react';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import FileUpload from '@/components/ui/FileUpload';
import type { Asset, AssetType } from '@/lib/types';

interface AssetFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; description?: string; file?: File; tags: string[] }) => void;
  asset?: Asset | null;
  type: AssetType;
  loading?: boolean;
}

const typeLabels: Record<AssetType, string> = {
  character: '人物',
  costume: '服装',
  scene: '场景',
  prop: '道具',
};

export default function AssetForm({
  isOpen,
  onClose,
  onSubmit,
  asset,
  type,
  loading = false,
}: AssetFormProps) {
  const isEdit = !!asset;
  const [name, setName] = useState(asset?.name || '');
  const [description, setDescription] = useState(asset?.description || '');
  const [file, setFile] = useState<File[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(asset?.tags || []);

  const handleAddTag = () => {
    const tag = tagInput.trim();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      name,
      description: description || undefined,
      file: file[0],
      tags,
    });
  };

  const handleClose = () => {
    if (!loading) {
      setName('');
      setDescription('');
      setFile([]);
      setTags([]);
      setTagInput('');
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={`${isEdit ? '编辑' : '新建'}${typeLabels[type]}`}
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={handleClose} disabled={loading}>
            取消
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            {isEdit ? '保存' : '创建'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="名称"
          placeholder={`请输入${typeLabels[type]}名称`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <div className="w-full">
          <label className="block text-sm font-medium text-text-primary mb-1.5">
            描述
          </label>
          <textarea
            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary-200 focus:outline-none transition-colors resize-none"
            rows={3}
            placeholder={`请输入${typeLabels[type]}描述（可选）`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {!isEdit && (
          <FileUpload
            label="上传文件"
            accept="image/*"
            maxSize={50}
            value={file}
            onChange={setFile}
            hint="支持 JPG、PNG 格式，最大 50MB"
          />
        )}

        {/* 标签 */}
        <div className="w-full">
          <label className="block text-sm font-medium text-text-primary mb-1.5">
            标签
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              className="flex-1 rounded-lg border border-border bg-white px-3 py-2 text-sm placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary-200 focus:outline-none"
              placeholder="输入标签后按回车"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
            />
            <Button type="button" variant="default" size="sm" onClick={handleAddTag}>
              添加
            </Button>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-50 text-primary text-xs rounded-full"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="hover:text-error"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}

'use client';

import { useState, useEffect, useCallback } from 'react';
import WorkGrid from '@/components/showcase/WorkGrid';
import Pagination from '@/components/ui/Pagination';
import Empty from '@/components/ui/Empty';
import { getMyWorks, deleteWork } from '@/lib/api/showcase';
import type { Work } from '@/lib/types';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';

export default function MyWorksPage() {
  const [works, setWorks] = useState<Work[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Work | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchWorks = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getMyWorks({ page, page_size: 12 });
      setWorks(response.items);
      setTotalPages(response.total_pages);
    } catch (error) {
      console.error('获取我的作品失败:', error);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchWorks();
  }, [fetchWorks]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteWork(deleteTarget.id);
      setWorks((prev) => prev.filter((w) => w.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (error) {
      console.error('删除作品失败:', error);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">我的作品</h1>
        <p className="text-text-secondary mt-1">管理你创建的所有作品</p>
      </div>

      <WorkGrid
        works={works}
        loading={loading}
        onWorkClick={(work) => setDeleteTarget(work)}
      />

      {!loading && totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      {/* 删除确认弹窗 */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="确认删除"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              取消
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={deleting}>
              确认删除
            </Button>
          </>
        }
      >
        <p className="text-sm text-text-secondary">
          确定要删除作品「{deleteTarget?.title}」吗？此操作不可撤销。
        </p>
      </Modal>
    </div>
  );
}

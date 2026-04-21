'use client';

import { useState, useEffect } from 'react';
import client from '@/lib/api/client';

interface User {
  id: string;
  email: string;
  nickname: string;
  role: string;
  credits_balance: number;
  status: string;
  created_at: string;
}

interface CreditLog {
  id: string;
  user_id: string;
  user_email: string;
  user_nickname: string;
  amount: number;
  balance_after: number;
  type: string;
  ref_type: string;
  ref_id: string;
  description: string;
  created_at: string;
}

export default function CreditsAdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [logs, setLogs] = useState<CreditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [logPage, setLogPage] = useState(1);
  const [logTotalPages, setLogTotalPages] = useState(1);
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustDescription, setAdjustDescription] = useState('');
  const [activeTab, setActiveTab] = useState<'users' | 'logs'>('users');

  useEffect(() => {
    fetchUsers();
    fetchLogs();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await client.get('/admin/users', {
        params: { page, page_size: 20, search },
      });
      setUsers(response.data.data.items);
      setTotalPages(response.data.data.total_pages);
    } catch (error) {
      console.error('获取用户列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    try {
      const response = await client.get('/admin/credits/logs', {
        params: { page: logPage, page_size: 20 },
      });
      setLogs(response.data.data.items);
      setLogTotalPages(response.data.data.total_pages);
    } catch (error) {
      console.error('获取积分记录失败:', error);
    }
  };

  const handleSearch = () => {
    setPage(1);
    fetchUsers();
  };

  const handleAdjustCredits = async () => {
    if (!selectedUser || !adjustAmount) return;

    const amount = parseInt(adjustAmount);
    if (isNaN(amount) || amount === 0) {
      alert('请输入有效的积分数量');
      return;
    }

    try {
      await client.post(`/admin/users/${selectedUser.id}/credits`, null, {
        params: { amount, description: adjustDescription },
      });
      setShowAdjustModal(false);
      setAdjustAmount('');
      setAdjustDescription('');
      fetchUsers();
      fetchLogs();
      alert('积分调整成功');
    } catch (error) {
      console.error('调整积分失败:', error);
      alert('调整积分失败');
    }
  };

  const openAdjustModal = (user: User) => {
    setSelectedUser(user);
    setShowAdjustModal(true);
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      recharge: '充值',
      consume: '消费',
      refund: '退款',
      admin_adjust: '管理员调整',
    };
    return labels[type] || type;
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      recharge: '#22c55e',
      consume: '#ef4444',
      refund: '#3b82f6',
      admin_adjust: '#a855f7',
    };
    return colors[type] || '#7d848e';
  };

  return (
    <div className="min-h-screen" style={{ background: '#000000' }}>
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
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
            ADMIN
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
            积分管理
          </h1>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('users')}
            style={{
              padding: '10px 20px',
              background: activeTab === 'users' ? '#ffffff' : '#1a1a1a',
              color: activeTab === 'users' ? '#000000' : '#a7a7a7',
              border: '1px solid #27272a',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            用户积分
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            style={{
              padding: '10px 20px',
              background: activeTab === 'logs' ? '#ffffff' : '#1a1a1a',
              color: activeTab === 'logs' ? '#000000' : '#a7a7a7',
              border: '1px solid #27272a',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            积分记录
          </button>
        </div>

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div>
            {/* Search */}
            <div className="flex gap-4 mb-6">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索用户邮箱或昵称..."
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  background: '#1a1a1a',
                  border: '1px solid #27272a',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
              <button
                onClick={handleSearch}
                style={{
                  padding: '12px 24px',
                  background: '#ffffff',
                  color: '#000000',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                搜索
              </button>
            </div>

            {/* Users Table */}
            <div
              style={{
                background: '#1a1a1a',
                border: '1px solid #27272a',
                borderRadius: '8px',
                overflow: 'hidden',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#030303' }}>
                    <th style={{ padding: '12px 16px', textAlign: 'left', color: '#a7a7a7', fontSize: '12px', fontWeight: 500 }}>用户</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', color: '#a7a7a7', fontSize: '12px', fontWeight: 500 }}>邮箱</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', color: '#a7a7a7', fontSize: '12px', fontWeight: 500 }}>积分</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', color: '#a7a7a7', fontSize: '12px', fontWeight: 500 }}>状态</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right', color: '#a7a7a7', fontSize: '12px', fontWeight: 500 }}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} style={{ borderBottom: '1px solid #27272a' }}>
                      <td style={{ padding: '12px 16px', color: '#ffffff', fontSize: '14px' }}>{user.nickname || '-'}</td>
                      <td style={{ padding: '12px 16px', color: '#7d848e', fontSize: '13px' }}>{user.email}</td>
                      <td style={{ padding: '12px 16px', color: '#22c55e', fontSize: '14px', fontWeight: 500 }}>{user.credits_balance}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            padding: '4px 8px',
                            background: user.status === 'active' ? '#22c55e20' : '#ef444420',
                            color: user.status === 'active' ? '#22c55e' : '#ef4444',
                            borderRadius: '4px',
                            fontSize: '12px',
                          }}
                        >
                          {user.status === 'active' ? '正常' : user.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <button
                          onClick={() => openAdjustModal(user)}
                          style={{
                            padding: '6px 12px',
                            background: '#27272a',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '4px',
                            fontSize: '12px',
                            cursor: 'pointer',
                          }}
                        >
                          调整积分
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              <div className="flex items-center justify-between p-4">
                <span style={{ fontSize: '13px', color: '#7d848e' }}>
                  共 {totalPages} 页
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => { setPage(p => Math.max(1, p - 1)); fetchUsers(); }}
                    disabled={page === 1}
                    style={{
                      padding: '8px 12px',
                      background: page === 1 ? '#030303' : '#27272a',
                      color: page === 1 ? '#7d848e' : '#ffffff',
                      border: 'none',
                      borderRadius: '4px',
                      fontSize: '12px',
                      cursor: page === 1 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    上一页
                  </button>
                  <button
                    onClick={() => { setPage(p => Math.min(totalPages, p + 1)); fetchUsers(); }}
                    disabled={page === totalPages}
                    style={{
                      padding: '8px 12px',
                      background: page === totalPages ? '#030303' : '#27272a',
                      color: page === totalPages ? '#7d848e' : '#ffffff',
                      border: 'none',
                      borderRadius: '4px',
                      fontSize: '12px',
                      cursor: page === totalPages ? 'not-allowed' : 'pointer',
                    }}
                  >
                    下一页
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Logs Tab */}
        {activeTab === 'logs' && (
          <div
            style={{
              background: '#1a1a1a',
              border: '1px solid #27272a',
              borderRadius: '8px',
              overflow: 'hidden',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#030303' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', color: '#a7a7a7', fontSize: '12px', fontWeight: 500 }}>用户</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', color: '#a7a7a7', fontSize: '12px', fontWeight: 500 }}>类型</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', color: '#a7a7a7', fontSize: '12px', fontWeight: 500 }}>积分变化</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', color: '#a7a7a7', fontSize: '12px', fontWeight: 500 }}>余额</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', color: '#a7a7a7', fontSize: '12px', fontWeight: 500 }}>说明</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', color: '#a7a7a7', fontSize: '12px', fontWeight: 500 }}>时间</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid #27272a' }}>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ color: '#ffffff', fontSize: '14px' }}>{log.user_nickname || '-'}</div>
                      <div style={{ color: '#7d848e', fontSize: '12px' }}>{log.user_email}</div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          padding: '4px 8px',
                          background: `${getTypeColor(log.type)}20`,
                          color: getTypeColor(log.type),
                          borderRadius: '4px',
                          fontSize: '12px',
                        }}
                      >
                        {getTypeLabel(log.type)}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: log.amount > 0 ? '#22c55e' : '#ef4444', fontSize: '14px', fontWeight: 500 }}>
                      {log.amount > 0 ? `+${log.amount}` : log.amount}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#7d848e', fontSize: '14px' }}>{log.balance_after}</td>
                    <td style={{ padding: '12px 16px', color: '#7d848e', fontSize: '13px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {log.description}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#7d848e', fontSize: '12px' }}>
                      {new Date(log.created_at).toLocaleString('zh-CN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="flex items-center justify-between p-4">
              <span style={{ fontSize: '13px', color: '#7d848e' }}>
                共 {logTotalPages} 页
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => { setLogPage(p => Math.max(1, p - 1)); fetchLogs(); }}
                  disabled={logPage === 1}
                  style={{
                    padding: '8px 12px',
                    background: logPage === 1 ? '#030303' : '#27272a',
                    color: logPage === 1 ? '#7d848e' : '#ffffff',
                    border: 'none',
                    borderRadius: '4px',
                    fontSize: '12px',
                    cursor: logPage === 1 ? 'not-allowed' : 'pointer',
                  }}
                >
                  上一页
                </button>
                <button
                  onClick={() => { setLogPage(p => Math.min(logTotalPages, p + 1)); fetchLogs(); }}
                  disabled={logPage === logTotalPages}
                  style={{
                    padding: '8px 12px',
                    background: logPage === logTotalPages ? '#030303' : '#27272a',
                    color: logPage === logTotalPages ? '#7d848e' : '#ffffff',
                    border: 'none',
                    borderRadius: '4px',
                    fontSize: '12px',
                    cursor: logPage === logTotalPages ? 'not-allowed' : 'pointer',
                  }}
                >
                  下一页
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Adjust Modal */}
      {showAdjustModal && selectedUser && (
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
              background: 'rgba(0,0,0,0.8)',
              backdropFilter: 'blur(4px)',
            }}
            onClick={() => setShowAdjustModal(false)}
          />
          <div
            style={{
              position: 'relative',
              background: '#1a1a1a',
              border: '1px solid #27272a',
              borderRadius: '12px',
              padding: '24px',
              maxWidth: '400px',
              width: '100%',
            }}
          >
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#ffffff', marginBottom: '20px' }}>
              调整积分
            </h2>
            <div style={{ marginBottom: '16px' }}>
              <p style={{ fontSize: '14px', color: '#7d848e', marginBottom: '8px' }}>用户</p>
              <p style={{ fontSize: '14px', color: '#ffffff' }}>{selectedUser.nickname || selectedUser.email}</p>
              <p style={{ fontSize: '12px', color: '#7d848e' }}>当前积分: {selectedUser.credits_balance}</p>
            </div>
            <div style={{ marginBottom: '16px' }}>
              <p style={{ fontSize: '14px', color: '#7d848e', marginBottom: '8px' }}>积分数量</p>
              <input
                type="number"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                placeholder="正数增加，负数减少"
                style={{
                  width: '100%',
                  padding: '12px',
                  background: '#030303',
                  border: '1px solid #27272a',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <p style={{ fontSize: '14px', color: '#7d848e', marginBottom: '8px' }}>操作说明</p>
              <input
                type="text"
                value={adjustDescription}
                onChange={(e) => setAdjustDescription(e.target.value)}
                placeholder="可选说明..."
                style={{
                  width: '100%',
                  padding: '12px',
                  background: '#030303',
                  border: '1px solid #27272a',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </div>
            <div className="flex gap-4">
              <button
                onClick={() => setShowAdjustModal(false)}
                style={{
                  flex: 1,
                  padding: '12px',
                  background: '#030303',
                  color: '#7d848e',
                  border: '1px solid #27272a',
                  borderRadius: '6px',
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                取消
              </button>
              <button
                onClick={handleAdjustCredits}
                style={{
                  flex: 1,
                  padding: '12px',
                  background: '#ffffff',
                  color: '#000000',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                确认
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
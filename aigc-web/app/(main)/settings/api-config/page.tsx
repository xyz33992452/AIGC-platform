'use client';

import { useState, useEffect, useCallback } from 'react';
import { getApiConfigs, createApiConfig, updateApiConfig, deleteApiConfig, getApiConfigTemplates, getApiConfigStats } from '@/lib/api/apiConfig';
import { getPlatformConfigs, updatePlatformConfig } from '@/lib/api/platformConfig';
import type { ApiConfig, ApiConfigTemplate, FunctionType, PlatformConfig } from '@/lib/types';

const FUNCTION_TYPE_OPTIONS: { value: FunctionType; label: string; description: string }[] = [
  { value: 'character_gen', label: '文生人物', description: '通过文字描述生成人物图片' },
  { value: 'motion_transfer', label: '动作迁移', description: '将舞蹈动作迁移到人物图片' },
  { value: 'image_to_video', label: '图生视频', description: '将静态图片转换为动态视频' },
];

const PROVIDER_OPTIONS = [
  { value: 'runninghub', label: 'RunningHub' },
  { value: 'openai', label: 'OpenAI' },
  { value: 'stability', label: 'Stability AI' },
  { value: 'midjourney', label: 'Midjourney' },
  { value: 'runway', label: 'Runway' },
  { value: 'pika', label: 'Pika' },
  { value: 'custom', label: '自定义' },
];

const PROVIDER_LABELS: Record<string, string> = {
  runninghub: 'RunningHub',
  openai: 'OpenAI',
  stability: 'Stability AI',
  midjourney: 'Midjourney',
  runway: 'Runway',
  pika: 'Pika',
  custom: '自定义',
};

export default function ApiConfigPage() {
  const [configs, setConfigs] = useState<ApiConfig[]>([]);
  const [templates, setTemplates] = useState<ApiConfigTemplate[]>([]);
  const [platformConfigs, setPlatformConfigs] = useState<PlatformConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showPlatformModal, setShowPlatformModal] = useState(false);
  const [editingConfig, setEditingConfig] = useState<ApiConfig | null>(null);
  const [editingPlatform, setEditingPlatform] = useState<string>('');
  const [formLoading, setFormLoading] = useState(false);
  const [statsMap, setStatsMap] = useState<Record<string, any>>({});

  // 接口配置表单
  const [formName, setFormName] = useState('');
  const [formProvider, setFormProvider] = useState('runninghub');
  const [formFunctionType, setFormFunctionType] = useState<FunctionType>('character_gen');
  const [formApiUrl, setFormApiUrl] = useState('');
  const [formAppId, setFormAppId] = useState('');
  const [formPriority, setFormPriority] = useState(0);

  // 平台配置表单
  const [formPlatformApiKey, setFormPlatformApiKey] = useState('');

  const fetchConfigs = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getApiConfigs({ page, page_size: 10 });
      setConfigs(response.items);
      setTotalPages(response.total_pages);
    } catch (error) {
      console.error('获取API配置列表失败:', error);
    } finally {
      setLoading(false);
    }
  }, [page]);

  const fetchTemplates = async () => {
    try {
      const response = await getApiConfigTemplates();
      setTemplates(response);
    } catch (error) {
      console.error('获取模板失败:', error);
    }
  };

  const fetchPlatformConfigs = async () => {
    try {
      const response = await getPlatformConfigs();
      setPlatformConfigs(response);
    } catch (error) {
      console.error('获取平台配置失败:', error);
    }
  };

  useEffect(() => {
    fetchConfigs();
    fetchTemplates();
    fetchPlatformConfigs();
  }, [fetchConfigs]);

  const resetForm = () => {
    setFormName('');
    setFormProvider('runninghub');
    setFormFunctionType('character_gen');
    setFormApiUrl('https://www.runninghub.cn/taskcenter/synchronous/api/v1/task/submit');
    setFormAppId('');
    setFormPriority(0);
    setEditingConfig(null);
  };

  const resetPlatformForm = () => {
    setFormPlatformApiKey('');
    setEditingPlatform('');
  };

  const handleCreate = () => {
    resetForm();
    setShowModal(true);
  };

  const handleEdit = (config: ApiConfig) => {
    setEditingConfig(config);
    setFormName(config.name);
    setFormProvider(config.provider);
    setFormFunctionType(config.function_type);
    setFormApiUrl(config.api_url);
    const template = config.request_template || {};
    setFormAppId((template as any).appId || '');
    setFormPriority(config.priority);
    setShowModal(true);
  };

  const handleEditPlatform = (provider: string) => {
    const config = platformConfigs.find((c) => c.provider === provider);
    setEditingPlatform(provider);
    setFormPlatformApiKey(config?.api_key || '');
    setShowPlatformModal(true);
  };

  const handleApplyTemplate = (template: ApiConfigTemplate) => {
    setFormName(template.name);
    setFormProvider(template.provider);
    setFormFunctionType(template.function_type);
    setFormApiUrl(template.api_url);
    setFormAppId((template.request_template as any).appId || '');
  };

  const handleSubmit = async () => {
    if (!formName.trim() || !formApiUrl.trim()) return;
    setFormLoading(true);
    try {
      const data = {
        name: formName,
        provider: formProvider,
        function_type: formFunctionType,
        api_url: formApiUrl,
        request_template: {
          appId: formAppId,
          instanceType: 'default',
        },
        priority: formPriority,
        is_active: true,
      };

      if (editingConfig) {
        const updated = await updateApiConfig(editingConfig.id, data);
        setConfigs((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      } else {
        const created = await createApiConfig(data);
        setConfigs((prev) => [created, ...prev]);
      }
      setShowModal(false);
      resetForm();
    } catch (error) {
      console.error('保存API配置失败:', error);
    } finally {
      setFormLoading(false);
    }
  };

  const handlePlatformSubmit = async () => {
    if (!editingPlatform) return;
    setFormLoading(true);
    try {
      await updatePlatformConfig(editingPlatform, { api_key: formPlatformApiKey });
      await fetchPlatformConfigs();
      setShowPlatformModal(false);
      resetPlatformForm();
    } catch (error) {
      console.error('保存平台配置失败:', error);
    } finally {
      setFormLoading(false);
    }
  };

  const handleToggleActive = async (config: ApiConfig) => {
    try {
      const updated = await updateApiConfig(config.id, { is_active: !config.is_active });
      setConfigs((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (error) {
      console.error('切换状态失败:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除此配置？')) return;
    try {
      await deleteApiConfig(id);
      setConfigs((prev) => prev.filter((c) => c.id !== id));
    } catch (error) {
      console.error('删除失败:', error);
    }
  };

  const handleViewStats = async (config: ApiConfig) => {
    try {
      const stats = await getApiConfigStats(config.id);
      setStatsMap((prev) => ({ ...prev, [config.id]: stats }));
    } catch (error) {
      console.error('获取统计失败:', error);
    }
  };

  const getFunctionTypeLabel = (type: FunctionType) => {
    return FUNCTION_TYPE_OPTIONS.find((o) => o.value === type)?.label || type;
  };

  const getPlatformApiKeyStatus = (provider: string) => {
    const config = platformConfigs.find((c) => c.provider === provider);
    return config?.api_key ? '已配置' : '未配置';
  };

  return (
    <div style={{ minHeight: '100vh', background: '#000000' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px' }}>
        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <p style={{ fontSize: '11px', fontWeight: 500, letterSpacing: '0.12em', color: '#767d88', marginBottom: '8px' }}>
            SETTINGS
          </p>
          <h1 style={{ fontSize: '36px', fontWeight: 600, lineHeight: 1.1, letterSpacing: '-0.02em', color: '#ffffff' }}>
            接口管理
          </h1>
          <p style={{ fontSize: '14px', color: '#7d848e', marginTop: '8px' }}>
            配置AI服务API，支持故障自动转移
          </p>
        </div>

        {/* Platform API Key Config Section */}
        <div style={{ marginBottom: '32px' }}>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#a7a7a7', marginBottom: '12px' }}>
            平台 API Key 配置（同一平台的接口共享）
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {['runninghub'].map((provider) => (
              <div
                key={provider}
                style={{
                  background: '#1a1a1a',
                  border: '1px solid #27272a',
                  borderRadius: '8px',
                  padding: '16px',
                  minWidth: '280px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <span style={{ fontSize: '14px', fontWeight: 500, color: '#ffffff' }}>
                      {PROVIDER_LABELS[provider] || provider}
                    </span>
                    <p style={{ fontSize: '12px', color: '#7d848e', marginTop: '4px' }}>
                      API Key: {getPlatformApiKeyStatus(provider)}
                    </p>
                  </div>
                  <button
                    onClick={() => handleEditPlatform(provider)}
                    style={{
                      padding: '8px 16px',
                      background: getPlatformApiKeyStatus(provider) === '已配置' ? 'transparent' : '#ffffff',
                      border: getPlatformApiKeyStatus(provider) === '已配置' ? '1px solid #27272a' : 'none',
                      borderRadius: '4px',
                      color: getPlatformApiKeyStatus(provider) === '已配置' ? '#a7a7a7' : '#000000',
                      fontSize: '12px',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    {getPlatformApiKeyStatus(provider) === '已配置' ? '修改' : '配置'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interface Config Section */}
        <div style={{ marginBottom: '24px' }}>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#a7a7a7', marginBottom: '12px' }}>
            接口配置（App ID、优先级等）
          </p>
          {/* Templates */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
            {templates.map((template, index) => (
              <button
                key={index}
                onClick={() => {
                  handleApplyTemplate(template);
                  setShowModal(true);
                }}
                style={{
                  padding: '10px 16px',
                  background: '#1a1a1a',
                  border: '1px solid #27272a',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                {template.name}
              </button>
            ))}
            <button
              onClick={handleCreate}
              style={{
                padding: '10px 16px',
                background: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                color: '#000000',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              自定义配置
            </button>
          </div>
        </div>

        {/* Config List */}
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 0' }}>
            <svg className="animate-spin" width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="#7d848e" strokeWidth="2" opacity="0.25" />
              <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="#7d848e" opacity="0.75" />
            </svg>
          </div>
        ) : configs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <p style={{ fontSize: '15px', color: '#a7a7a7' }}>暂无接口配置</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {configs.map((config) => (
              <div
                key={config.id}
                style={{
                  background: '#1a1a1a',
                  border: '1px solid #27272a',
                  borderRadius: '8px',
                  padding: '16px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', background: '#030303', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7d848e" strokeWidth="1.5">
                        <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 500, color: '#ffffff' }}>{config.name}</span>
                        <span style={{ fontSize: '11px', fontWeight: 500, letterSpacing: '0.05em', color: config.is_active ? '#4ade80' : '#7d848e', background: config.is_active ? 'rgba(74, 222, 128, 0.1)' : '#030303', border: '1px solid', borderColor: config.is_active ? 'rgba(74, 222, 128, 0.3)' : '#27272a', borderRadius: '4px', padding: '2px 8px' }}>
                          {config.is_active ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                        {config.is_default && (
                          <span style={{ fontSize: '11px', color: '#a7a7a7', background: '#030303', border: '1px solid #27272a', borderRadius: '4px', padding: '2px 8px' }}>DEFAULT</span>
                        )}
                      </div>
                      <p style={{ fontSize: '12px', color: '#7d848e', marginTop: '4px' }}>
                        {config.provider} · {getFunctionTypeLabel(config.function_type)} · App ID: {(config.request_template as any)?.appId || '未设置'}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button onClick={() => handleViewStats(config)} style={{ padding: '6px 12px', background: 'transparent', border: '1px solid #27272a', borderRadius: '4px', color: '#a7a7a7', fontSize: '12px', cursor: 'pointer' }}>统计</button>
                    <button onClick={() => handleToggleActive(config)} style={{ padding: '6px 12px', background: config.is_active ? '#1a1a1a' : '#ffffff', border: config.is_active ? '1px solid #27272a' : 'none', borderRadius: '4px', color: config.is_active ? '#a7a7a7' : '#000000', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}>
                      {config.is_active ? '禁用' : '启用'}
                    </button>
                    <button onClick={() => handleEdit(config)} style={{ padding: '6px 12px', background: 'transparent', border: '1px solid #27272a', borderRadius: '4px', color: '#a7a7a7', fontSize: '12px', cursor: 'pointer' }}>编辑</button>
                    {!config.is_default && (
                      <button onClick={() => handleDelete(config.id)} style={{ padding: '6px 12px', background: 'transparent', border: '1px solid #27272a', borderRadius: '4px', color: '#ef4444', fontSize: '12px', cursor: 'pointer' }}>删除</button>
                    )}
                  </div>
                </div>

                {statsMap[config.id] && (
                  <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #27272a' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
                      <div style={{ textAlign: 'center' }}>
                        <p style={{ fontSize: '24px', fontWeight: 600, color: '#ffffff' }}>{statsMap[config.id].total_calls || 0}</p>
                        <p style={{ fontSize: '11px', color: '#7d848e' }}>总调用</p>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <p style={{ fontSize: '24px', fontWeight: 600, color: '#4ade80' }}>{statsMap[config.id].success_count || 0}</p>
                        <p style={{ fontSize: '11px', color: '#7d848e' }}>成功</p>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <p style={{ fontSize: '24px', fontWeight: 600, color: '#ef4444' }}>{statsMap[config.id].fail_count || 0}</p>
                        <p style={{ fontSize: '11px', color: '#7d848e' }}>失败</p>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <p style={{ fontSize: '24px', fontWeight: 600, color: '#ffffff' }}>{statsMap[config.id].avg_response_ms || 0}ms</p>
                        <p style={{ fontSize: '11px', color: '#7d848e' }}>平均延迟</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Interface Config Modal */}
        {showModal && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }} onClick={() => { setShowModal(false); resetForm(); }} />
            <div style={{ position: 'relative', background: '#1a1a1a', border: '1px solid #27272a', borderRadius: '12px', padding: '24px', maxWidth: '480px', width: '100%', maxHeight: '90vh', overflow: 'auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#ffffff' }}>{editingConfig ? '编辑配置' : '新建配置'}</h2>
                <button onClick={() => { setShowModal(false); resetForm(); }} style={{ background: 'transparent', border: 'none', color: '#7d848e', cursor: 'pointer', padding: '4px' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Function Type */}
                <div>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: '#a7a7a7', marginBottom: '8px' }}>功能类型</p>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {FUNCTION_TYPE_OPTIONS.map((opt) => (
                      <button key={opt.value} onClick={() => setFormFunctionType(opt.value)} style={{ padding: '8px 12px', background: formFunctionType === opt.value ? '#ffffff' : '#030303', border: formFunctionType === opt.value ? 'none' : '1px solid #27272a', borderRadius: '4px', color: formFunctionType === opt.value ? '#000000' : '#a7a7a7', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Name */}
                <div>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: '#a7a7a7', marginBottom: '8px' }}>配置名称</p>
                  <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="例如：RunningHub 文生人物" style={{ width: '100%', padding: '10px 12px', background: '#030303', border: '1px solid #27272a', borderRadius: '6px', color: '#ffffff', fontSize: '14px', outline: 'none' }} />
                </div>

                {/* Provider */}
                <div>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: '#a7a7a7', marginBottom: '8px' }}>服务提供商</p>
                  <select value={formProvider} onChange={(e) => setFormProvider(e.target.value)} style={{ width: '100%', padding: '10px 12px', background: '#030303', border: '1px solid #27272a', borderRadius: '6px', color: '#ffffff', fontSize: '14px', outline: 'none' }}>
                    {PROVIDER_OPTIONS.map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
                  </select>
                </div>

                {/* API URL */}
                <div>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: '#a7a7a7', marginBottom: '8px' }}>API 地址</p>
                  <input type="text" value={formApiUrl} onChange={(e) => setFormApiUrl(e.target.value)} placeholder="https://api.example.com/v1" style={{ width: '100%', padding: '10px 12px', background: '#030303', border: '1px solid #27272a', borderRadius: '6px', color: '#ffffff', fontSize: '14px', outline: 'none' }} />
                </div>

                {/* App ID */}
                <div>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: '#a7a7a7', marginBottom: '8px' }}>App ID</p>
                  <input type="text" value={formAppId} onChange={(e) => setFormAppId(e.target.value)} placeholder="RunningHub 应用 ID" style={{ width: '100%', padding: '10px 12px', background: '#030303', border: '1px solid #27272a', borderRadius: '6px', color: '#ffffff', fontSize: '14px', outline: 'none' }} />
                </div>

                {/* Priority */}
                <div>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: '#a7a7a7', marginBottom: '8px' }}>优先级（数字越大优先级越高）</p>
                  <input type="number" value={formPriority} onChange={(e) => setFormPriority(Number(e.target.value))} style={{ width: '100%', padding: '10px 12px', background: '#030303', border: '1px solid #27272a', borderRadius: '6px', color: '#ffffff', fontSize: '14px', outline: 'none' }} />
                </div>

                <p style={{ fontSize: '11px', color: '#7d848e' }}>
                  提示：API Key 请在上方"平台配置"区域统一设置
                </p>
              </div>

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button onClick={() => { setShowModal(false); resetForm(); }} style={{ padding: '10px 20px', background: 'transparent', border: '1px solid #27272a', borderRadius: '6px', color: '#a7a7a7', fontSize: '13px', fontWeight: 500, cursor: 'pointer' }}>取消</button>
                <button onClick={handleSubmit} disabled={!formName.trim() || !formApiUrl.trim() || formLoading} style={{ padding: '10px 20px', background: !formName.trim() || !formApiUrl.trim() || formLoading ? '#333333' : '#ffffff', color: '#000000', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: !formName.trim() || !formApiUrl.trim() || formLoading ? 'not-allowed' : 'pointer' }}>
                  {formLoading ? '保存中...' : '保存'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Platform API Key Modal */}
        {showPlatformModal && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }} onClick={() => { setShowPlatformModal(false); resetPlatformForm(); }} />
            <div style={{ position: 'relative', background: '#1a1a1a', border: '1px solid #27272a', borderRadius: '12px', padding: '24px', maxWidth: '400px', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#ffffff' }}>
                  配置 {PROVIDER_LABELS[editingPlatform] || editingPlatform} API Key
                </h2>
                <button onClick={() => { setShowPlatformModal(false); resetPlatformForm(); }} style={{ background: 'transparent', border: 'none', color: '#7d848e', cursor: 'pointer', padding: '4px' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>

              <div>
                <p style={{ fontSize: '13px', fontWeight: 500, color: '#a7a7a7', marginBottom: '8px' }}>API Key</p>
                <input type="password" value={formPlatformApiKey} onChange={(e) => setFormPlatformApiKey(e.target.value)} placeholder="请输入 API Key" style={{ width: '100%', padding: '10px 12px', background: '#030303', border: '1px solid #27272a', borderRadius: '6px', color: '#ffffff', fontSize: '14px', outline: 'none' }} />
                <p style={{ fontSize: '11px', color: '#7d848e', marginTop: '8px' }}>
                  此 API Key 将用于该平台的所有接口
                </p>
              </div>

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button onClick={() => { setShowPlatformModal(false); resetPlatformForm(); }} style={{ padding: '10px 20px', background: 'transparent', border: '1px solid #27272a', borderRadius: '6px', color: '#a7a7a7', fontSize: '13px', fontWeight: 500, cursor: 'pointer' }}>取消</button>
                <button onClick={handlePlatformSubmit} disabled={formLoading} style={{ padding: '10px 20px', background: formLoading ? '#333333' : '#ffffff', color: '#000000', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: formLoading ? 'not-allowed' : 'pointer' }}>
                  {formLoading ? '保存中...' : '保存'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
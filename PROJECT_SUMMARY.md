# AIGC 视频生成平台 MVP1 — 项目全流程总结

> 本文档记录了从立项到完成的全过程，用于 Trae Solo 挑战赛参赛提交。

---

## 一、项目立项与架构设计

| 阶段 | 内容 |
|------|------|
| **项目定位** | AIGC 视频生成平台 MVP1，面向国内用户的 AI 视频创作工具 |
| **技术栈选型** | 前端 Next.js 15 + React 19 + Tailwind CSS + Zustand；后端 FastAPI + SQLAlchemy + SQLite + Huey（异步任务队列）；对象存储 MinIO |
| **架构模式** | 前后端分离，monorepo 结构（`aigc-web/` + `aigc-server/`） |
| **核心功能模块** | ① 用户认证 ② 人物生成（对接 RunningHub API）③ 动作迁移 ④ 资产管理（人物/服装/场景/道具）⑤ 视频工具（去AI味/抠像/合并/模糊/白噪音）⑥ 作品展示大厅 ⑦ 接口管理（API Config） |

### 产出文件

**文档/配置文件：**

| 文件 | 说明 |
|------|------|
| `README.md` | 项目说明文档 |
| `.env.example` | 环境变量模板（RunningHub API Key、数据库、MinIO 配置） |
| `docker-compose.yml` | Docker 编排（5 个服务：web、api、worker-generation、worker-video、minio） |
| `aigc-server/Dockerfile` | 后端 Docker 镜像 |
| `aigc-web/Dockerfile` | 前端 Docker 镜像 |
| `aigc-server/requirements.txt` | Python 依赖清单（17 个包） |
| `aigc-web/package.json` | Node.js 依赖清单（next 15.1.0、react 19、zustand、axios、tailwind） |
| `aigc-web/next.config.ts` | Next.js 配置（API rewrite、图片配置） |
| `aigc-web/tailwind.config.ts` | Tailwind CSS 配置 |
| `aigc-web/tsconfig.json` | TypeScript 配置 |
| `aigc-web/postcss.config.mjs` | PostCSS 配置 |

**后端核心文件：**

| 文件 | 说明 |
|------|------|
| `aigc-server/app/main.py` | FastAPI 应用入口，启动事件（建表、初始化 MinIO、加载默认配置） |
| `aigc-server/app/config.py` | 配置管理（Pydantic Settings） |
| `aigc-server/app/core/database.py` | SQLAlchemy 数据库连接 |
| `aigc-server/app/core/middleware.py` | 中间件（CORS 等） |
| `aigc-server/app/models/` | 8 个数据模型：User, Work, GenerationTask, VideoTask, ApiConfig, Asset(Character/Costume/Scene/Prop), Subscription |
| `aigc-server/app/schemas/` | 9 个 Pydantic Schema：auth, user, generation, video_process, showcase, asset, api_config, subscription, common |
| `aigc-server/app/api/v1/` | 7 个路由模块：auth, users, showcase, generation, video_process, assets, api_config |
| `aigc-server/app/services/` | 7 个业务服务：auth_service, user_service, showcase_service, generation_service, video_process_service, asset_service, api_config_service |
| `aigc-server/app/adapters/` | 3 个适配器：base, runninghub（RunningHub API 对接）, content_safety |
| `aigc-server/app/tasks/` | 异步任务：huey_app（Huey 配置）、generation_tasks（生成任务）、video_tasks（视频处理） |
| `aigc-server/app/utils/` | 工具类：security（JWT+bcrypt）、pagination、storage（MinIO）、ffmpeg |

**前端核心文件：**

| 文件 | 说明 |
|------|------|
| `aigc-web/app/layout.tsx` | 根布局（Inter 字体、dark 模式） |
| `aigc-web/app/page.tsx` | 根页面（re-export showcase） |
| `aigc-web/app/globals.css` | 全局样式（暗色主题、自定义滚动条） |
| `aigc-web/app/(auth)/login/page.tsx` | 登录页 |
| `aigc-web/app/(auth)/register/page.tsx` | 注册页 |
| `aigc-web/app/(main)/layout.tsx` | 主布局（Sidebar + 底部导航） |
| `aigc-web/app/(main)/page.tsx` | 首页 Showcase（Hero + 标签筛选 + 瀑布流） |
| `aigc-web/app/(main)/works/page.tsx` | 我的作品 |
| `aigc-web/app/(main)/generate/character/page.tsx` | 人物生成 |
| `aigc-web/app/(main)/generate/motion/page.tsx` | 动作迁移 |
| `aigc-web/app/(main)/assets/page.tsx` | 资产管理总览 |
| `aigc-web/app/(main)/assets/characters/page.tsx` | 人物管理 CRUD |
| `aigc-web/app/(main)/assets/costumes/page.tsx` | 服装管理 |
| `aigc-web/app/(main)/assets/scenes/page.tsx` | 场景管理 |
| `aigc-web/app/(main)/assets/props/page.tsx` | 道具管理 |
| `aigc-web/app/(main)/tools/page.tsx` | 工具总览 |
| `aigc-web/app/(main)/tools/de-ai/page.tsx` | 去 AI 味 |
| `aigc-web/app/(main)/tools/matting/page.tsx` | 抠像 |
| `aigc-web/app/(main)/tools/merge/page.tsx` | 合并 |
| `aigc-web/app/(main)/tools/blur/page.tsx` | 模糊 |
| `aigc-web/app/(main)/tools/noise/page.tsx` | 白噪音 |
| `aigc-web/app/(main)/settings/api-config/page.tsx` | 接口管理 |
| `aigc-web/components/layout/Sidebar.tsx` | 侧边栏 + 移动端底部导航 |
| `aigc-web/components/ui/` | 14 个 UI 组件：Button, Input, Card, Badge, Modal, Select, Slider, Spinner, Switch, Tabs, Pagination, Empty, FileUpload, VideoPlayer |
| `aigc-web/components/asset/` | AssetCard, AssetForm, AssetGrid |
| `aigc-web/components/generation/` | GenerationResult, TaskHistory |
| `aigc-web/components/showcase/` | WorkCard, WorkGrid |
| `aigc-web/components/video/` | VideoProcessPanel, VideoUpload |
| `aigc-web/lib/api/` | 7 个 API 模块：client, auth, showcase, generation, video, assets, apiConfig |
| `aigc-web/lib/store/` | authStore, generationStore（Zustand 状态管理） |
| `aigc-web/lib/hooks/` | useAuth, usePolling |
| `aigc-web/lib/types/index.ts` | 全局 TypeScript 类型定义 |

---

## 二、设计系统选型与 UI 重设计

| 阶段 | 内容 |
|------|------|
| **设计系统调研** | 用户要求研究 GitHub 上的 getDesign.md / awesome-design-md 项目 |
| **工具安装** | 通过 `npx getdesign@latest add runwayml` 安装了 RunwayML 设计规范 |
| **风格选择** | 选定 **RunwayML**（AI 视频生成平台）作为设计参考，原因：与本项目定位高度契合 |
| **设计系统核心** | 纯黑 `#000000` 背景、surface `#1a1a1a`、边框 `#27272a`、Inter 字体、无阴影无渐变、大标题负字间距、全大写英文标签 |
| **UI 重设计范围** | 20+ 个前端文件全面重写，包括：登录/注册页、首页 Showcase、Sidebar 导航、人物生成页、动作迁移页、视频工具页、资产管理页、所有 UI 组件库 |

### 产出文件

| 文件 | 说明 |
|------|------|
| `DESIGN.md` | 项目级设计系统文件（通过 `npx getdesign@latest add runwayml` 安装） |
| `runwayml/DESIGN.md` | RunwayML 设计规范源文件（颜色、字体、间距、组件规范） |
| `aigc-web/tailwind.config.ts` | **重写** — RunwayML 色彩系统（14 个 runway.* 颜色）、Inter + JetBrains Mono 字体、自定义字号 |
| `aigc-web/app/globals.css` | **重写** — `color-scheme: dark`、`box-shadow: none !important`、自定义滚动条、`.cinematic-card` |
| `aigc-web/components/layout/Sidebar.tsx` | **重写** — 60px 桌面侧边栏 + 5-tab 移动端底部栏 |
| `aigc-web/components/ui/Button.tsx` | **重写** — 3 种变体（default/primary/ghost）、无阴影 |
| `aigc-web/components/ui/Input.tsx` | **重写** — 暗色输入框 |
| `aigc-web/components/ui/Card.tsx` | **重写** — bg-runway-surface |
| `aigc-web/components/ui/Badge.tsx` | **重写** — 大写标签 |
| `aigc-web/components/ui/Modal.tsx` | **重写** — 暗色模态框 |
| `aigc-web/app/(auth)/login/page.tsx` | **重写** — 纯黑背景 + SVG 噪点纹理 + 径向渐变暗角 |
| `aigc-web/app/(auth)/register/page.tsx` | **重写** — 同登录风格 |
| `aigc-web/app/(main)/page.tsx` | **重写** — Hero 标题 + 标签筛选 + CSS columns 瀑布流 |
| `aigc-web/app/(main)/generate/character/page.tsx` | **重写** — 左右分栏（提示词 + 风格/比例选择） |
| `aigc-web/app/(main)/generate/motion/page.tsx` | **重写** — 双上传区域 |
| `aigc-web/app/(main)/tools/de-ai/page.tsx` | **重写** — 滑块参数 + 一键推荐 |
| `aigc-web/app/(main)/assets/page.tsx` | **新建** — 4 卡片资产总览 |
| `aigc-web/app/(main)/tools/page.tsx` | **新建** — 5 卡片工具总览 |
| `aigc-web/app/(main)/assets/characters/page.tsx` | **新建** — 网格 + 创建/编辑/删除模态框 |
| `aigc-web/app/layout.tsx` | **修改** — next/font/google Inter、`<html className="dark">` |
| `aigc-web/next.config.ts` | **修改** — 移除 Turbopack 配置 |
| `aigc-web/package.json` | **修改** — 锁定 next@15.1.0、react@19.0.0 |

---

## 三、后端测试与 Bug 修复（第一轮）

| 步骤 | 内容 |
|------|------|
| 1 | 在云端启动后端服务，对 28 个 API 端点逐一测试 |
| 2 | 发现 **10 个 Bug**，逐一修复 |
| 3 | 编写/修复单元测试，最终 **59/59 全部通过** |

### Bug 清单（第一轮）

| # | Bug | 修复方式 |
|---|-----|---------|
| 1 | passlib + bcrypt 5.0 不兼容，密码哈希失败 | 改用直接调用 `bcrypt.hashpw()`/`bcrypt.checkpw()` |
| 2 | 注册接口不返回 token，前端注册后无法自动登录 | 注册成功后调用 `auth_service.login()` 返回 token |
| 3 | Showcase 公开端点（列表/详情/标签）错误要求认证 | 移除 `get_current_user` 依赖 |
| 4 | `/api-config/templates` 被 `/{config_id}` 路由遮蔽返回 405 | 将静态路由移到动态路由之前 |
| 5 | 视频处理路由前缀 `/video` 与前端不匹配 | 改为 `/video-process` |
| 6 | `VideoTaskCreate` schema 包含多余 `task_type` 字段导致 422 | 移除该字段 |
| 7 | 无 MinIO 时 AssetService 启动崩溃 | 改为懒加载 `@property` + 本地文件降级 |
| 8 | `start.bat` 中文编码导致 CMD 解析失败 | 改用英文文本 + `chcp 936` |
| 9 | Next.js 16 Turbopack 在 monorepo 中报 workspace root 错误 | 降级到 Next.js 15.1.0 |
| 10 | 测试用户共享导致积分耗尽 | 每个测试用唯一 UUID 邮箱 |

### 产出文件

| 文件 | 说明 |
|------|------|
| `aigc-server/tests/conftest.py` | **修复** — 每个测试用唯一 UUID 邮箱避免积分耗尽 |
| `aigc-server/tests/test_auth.py` | **修复** — email 断言改为 `assert "@example.com" in` |
| `aigc-server/tests/test_showcase.py` | **修复** — 公开端点测试改为 assert 200 |
| `aigc-server/tests/test_video_process.py` | **修复** — URL 改为 `/video-process/`、移除 `task_type` |
| `aigc-server/tests/test_generation.py` | 单元测试（人物生成 + 任务查询） |
| `aigc-server/tests/test_api_config.py` | 单元测试（API 配置 CRUD） |
| `aigc-server/tests/test_assets.py` | 单元测试（资产 CRUD） |
| `aigc-server/app/utils/security.py` | **重写** — 移除 passlib，直接用 bcrypt |
| `aigc-server/app/api/v1/auth.py` | **修复** — 注册后自动登录返回 token |
| `aigc-server/app/services/auth_service.py` | **修复** — bcrypt 异常捕获 |
| `aigc-server/app/api/v1/showcase.py` | **修复** — 公开端点移除认证 + 新增 `/my-works` 端点 |
| `aigc-server/app/services/showcase_service.py` | **修复** — `is_public` 支持None（查全部） |
| `aigc-server/app/api/v1/api_config.py` | **修复** — `/templates` 路由移到 `/{config_id}` 之前 |
| `aigc-server/app/api/v1/video_process.py` | **修复** — 路由前缀改为 `/video-process` |
| `aigc-server/app/schemas/video_process.py` | **修复** — 移除 `task_type` 字段 |
| `aigc-server/app/services/asset_service.py` | **修复** — MinIO 懒加载 + 本地文件降级 |

---

## 四、前端 E2E 测试与 Bug 修复（第二轮）

| 步骤 | 内容 |
|------|------|
| 1 | 16 个前端页面全部渲染验证（HTTP 200） |
| 2 | 浏览器端到端测试：注册流程、登录流程、首页展示 |
| 3 | 创建 6 条 Showcase 测试数据验证首页瀑布流 |
| 4 | 发现并修复 **9 个前后端对接 Bug** |

### Bug 清单（第二轮）

| # | Bug | 修复方式 |
|---|-----|---------|
| 1 | `app/page.tsx` 无条件 `redirect('/works')`，showcase 首页永远不显示 | 改为 re-export `(main)/page.tsx` |
| 2 | Sidebar"首页"链接指向 `/works` 而非 `/` | 修改桌面端和移动端 href |
| 3 | 前端资产 API 用单数 `/assets/character`，后端用复数 `/assets/characters` | 添加 `typeToPath` 映射表 |
| 4 | 人物创建前端发 FormData，后端期望 JSON `CharacterCreate` | 新增 `createCharacter`/`updateCharacter` 专用方法 |
| 5 | 后端返回 `style_tags` 字符串，前端期望 `tags` 数组导致页面崩溃 | 添加数据转换层 |
| 6 | 后端缺少 `/showcase/my-works` 路由 | 新增该端点，支持 `is_public=None` 查全部 |
| 7 | 前端 API 配置用 `/api-configs`，后端是 `/api-config` | 统一为 `/api-config` |
| 8 | 视频工具前端用 `/video-tools`，后端是 `/video-process` | 统一为 `/video-process` |
| 9 | 动作迁移前端用 `/generation/motion-transfer`，后端是 `/generation/motion` | 修正路径 |

### 产出文件

| 文件 | 说明 |
|------|------|
| `aigc-web/app/page.tsx` | **修复** — 删除 `redirect('/works')`，改为 re-export showcase |
| `aigc-web/components/layout/Sidebar.tsx` | **修复** — "首页" href 改为 `/`（桌面端 + 移动端） |
| `aigc-web/lib/api/assets.ts` | **重写** — 添加 `typeToPath` 映射（单数→复数）+ 新增 `createCharacter`/`updateCharacter` 专用方法 |
| `aigc-web/lib/api/apiConfig.ts` | **修复** — `/api-configs` → `/api-config` |
| `aigc-web/lib/api/video.ts` | **修复** — `/video-tools` → `/video-process` |
| `aigc-web/lib/api/generation.ts` | **修复** — `/motion-transfer` → `/motion` + 新增 `getCharacterTask`/`getMotionTask` |
| `aigc-web/app/(main)/assets/characters/page.tsx` | **修复** — 数据转换层（`style_tags` 字符串 → `tags` 数组） |

---

## 五、部署方案

| 内容 | 说明 |
|------|------|
| Docker 部署 | `start-docker.bat` — 一键启动（含 MinIO + 2个 Worker） |
| 原生部署 | `start-native.bat` — 不需要 Docker，直接运行（推荐开发用） |
| 环境要求 | Python 3.10+、Node.js 18+（原生方式）；或 Docker Desktop（Docker 方式） |

### 产出文件

| 文件 | 说明 |
|------|------|
| `scripts/start-docker.bat` | **新建** — Docker 一键启动（Windows） |
| `scripts/start-native.bat` | **新建** — 原生一键启动（Windows，不需要 Docker） |
| `scripts/start-native.sh` | **新建** — 原生一键启动（Mac/Linux） |
| `scripts/start.sh` | Docker 启动（Linux 原有） |
| `scripts/stop.sh` | 停止服务（Linux 原有） |

---

## 六、项目文件结构

```
aigc-platform/
├── aigc-server/          # 后端 FastAPI
│   ├── app/
│   │   ├── api/v1/       # 路由层（auth, showcase, generation, video_process, assets, api_config）
│   │   ├── services/     # 业务逻辑层
│   │   ├── models/       # 数据模型（User, Work, GenerationTask, VideoTask, Asset 等）
│   │   ├── schemas/      # Pydantic 请求/响应模型
│   │   ├── adapters/     # 外部 API 适配器（RunningHub）
│   │   ├── tasks/        # Huey 异步任务
│   │   └── utils/        # 工具类（security, pagination, storage, ffmpeg）
│   └── tests/            # 59 个单元测试
├── aigc-web/             # 前端 Next.js 15
│   ├── app/              # 页面路由（auth/main 两个路由组）
│   ├── components/       # 组件库（layout/ui/asset/generation/showcase/video）
│   └── lib/api/          # API 调用层
├── scripts/              # 启动脚本
│   ├── start-docker.bat  # Docker 一键启动
│   ├── start-native.bat  # 原生一键启动（Windows）
│   └── start-native.sh   # 原生一键启动（Mac/Linux）
├── docker-compose.yml    # Docker 编排
├── DESIGN.md             # RunwayML 设计系统规范
└── .env.example          # 环境变量模板
```

---

## 七、关键数据

| 指标 | 数值 |
|------|------|
| 后端 API 端点 | 28+ |
| 单元测试 | 59 个（全部通过） |
| 前端页面 | 16 个（全部正常渲染） |
| 发现并修复的 Bug | 19 个 |
| 重设计的 UI 文件 | 20+ 个 |
| 设计系统 | RunwayML cinematic dark theme |
| 后端 Python 文件 | 30+ 个 |
| 前端 TypeScript/TSX 文件 | 40+ 个 |
| 新建的文件 | 8 个（新页面 + 启动脚本 + 设计系统） |
| 测试文件 | 7 个（59 个测试用例） |

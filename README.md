# AIGC 视频生成平台

一站式 AI 视频生成工作台 —— 从素材到成品，全流程智能生产。

## 功能特性

### 核心功能
- **人物生成**：通过文本描述生成人物图片（文生图），支持多种风格
- **动作迁移**：根据人物照片和舞蹈视频，生成人物模仿跳舞的新视频
- **AIGC资产管理**：统一管理人物、服装、场景、道具等创作素材
- **接口管理**：自由配置和切换 AI 生成接口，支持故障自动转移
- **去AI味工具**：清除元数据、添加噪点、色彩微调、帧间扰动，提升真实感
- **视频处理工具集**：抠像、合并、模糊、白噪音、格式转换、视频拼接

### 技术亮点
- 响应式设计，PC端和移动端均可使用
- RunningHub AI应用API 集成，支持自定义工作流
- 异步任务队列，生成和视频处理不阻塞
- 一键 Docker Compose 部署

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Next.js 15 + React 19 + TypeScript + Tailwind CSS |
| 后端 | Python FastAPI + SQLAlchemy + SQLite |
| 任务队列 | Huey + SQLite |
| 对象存储 | MinIO |
| 视频处理 | FFmpeg |
| AI能力 | RunningHub AI应用API |
| 部署 | Docker + Docker Compose |

## 快速开始

### 前置条件
- Docker 20.10+
- Docker Compose V2+
- （可选）RunningHub API Key

### 一键启动

**Linux / macOS:**
```bash
git clone <repository-url>
cd aigc-platform
chmod +x scripts/*.sh
./scripts/start.sh
```

**Windows:**
```cmd
git clone <repository-url>
cd aigc-platform
scripts\start.bat
```

### 配置 RunningHub API Key

1. 编辑项目根目录的 `.env` 文件
2. 填入您的 RunningHub API Key：
```
RUNNINGHUB_API_KEY=your_api_key_here
```

3. 重启服务：`docker compose restart`

> 如果不配置 API Key，平台仍可正常启动，但人物生成和动作迁移功能不可用。

### 访问地址

| 服务 | 地址 |
|------|------|
| 前端 | http://localhost:3000 |
| 后端 API | http://localhost:8000 |
| API 文档 (Swagger) | http://localhost:8000/docs |
| MinIO 控制台 | http://localhost:9001 |

### 默认账号

首次启动后请通过注册页面创建账号。新用户自动赠送 100 积分。

## 项目结构

```
aigc-platform/
├── aigc-server/              # 后端服务
│   ├── app/
│   │   ├── api/v1/           # API 路由
│   │   ├── models/           # 数据模型
│   │   ├── schemas/          # 数据校验
│   │   ├── services/         # 业务逻辑
│   │   ├── adapters/         # 外部API适配器
│   │   ├── tasks/            # 异步任务
│   │   ├── utils/            # 工具函数
│   │   └── core/             # 核心配置
│   ├── tests/                # 测试
│   ├── requirements.txt
│   └── Dockerfile
├── aigc-web/                 # 前端服务
│   ├── app/                  # Next.js App Router 页面
│   ├── components/           # React 组件
│   ├── lib/                  # 工具库
│   └── Dockerfile
├── scripts/                  # 启动脚本
│   ├── start.sh
│   ├── start.bat
│   └── stop.sh
├── docker-compose.yml
├── .env.example
└── README.md
```

## 常用命令

```bash
# 启动所有服务
docker compose up -d --build

# 查看日志
docker compose logs -f

# 查看某个服务日志
docker compose logs -f api
docker compose logs -f web

# 停止所有服务
docker compose down

# 重启某个服务
docker compose restart api

# 重新构建并启动
docker compose up -d --build

# 清除所有数据（谨慎使用）
docker compose down -v
```

## 本地开发

### 后端开发

```bash
cd aigc-server

# 安装依赖
pip install -r requirements.txt

# 启动 MinIO（Docker）
docker run -d -p 9000:9000 -p 9001:9001 \
  -e MINIO_ROOT_USER=minioadmin \
  -e MINIO_ROOT_PASSWORD=minioadmin \
  minio/minio server /data --console-address ":9001"

# 启动后端
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# 运行测试
pytest tests/ -v

# 启动 Huey Worker（新终端）
python -m huey_consumer app.tasks.huey_app -w 2 -k thread
```

### 前端开发

```bash
cd aigc-web

# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

## API 文档

启动后端后访问 http://localhost:8000/docs 查看完整的 Swagger API 文档。

主要 API 端点：

| 模块 | 端点 | 说明 |
|------|------|------|
| 认证 | POST /api/v1/auth/register | 注册 |
| 认证 | POST /api/v1/auth/login | 登录 |
| 资产 | GET /api/v1/assets/characters | 人物列表 |
| 资产 | POST /api/v1/assets/characters | 创建人物 |
| 生成 | POST /api/v1/generation/character | 文生图 |
| 生成 | POST /api/v1/generation/motion | 动作迁移 |
| 视频工具 | POST /api/v1/video/de-ai | 去AI味 |
| 接口管理 | GET /api/v1/api-config | API配置列表 |
| 作品展示 | GET /api/v1/showcase/works | 作品列表 |

## 测试

```bash
cd aigc-server

# 运行所有测试
pytest tests/ -v

# 运行特定模块测试
pytest tests/test_auth.py -v
pytest tests/test_assets.py -v
pytest tests/test_generation.py -v

# 查看测试覆盖率
pytest tests/ --cov=app --cov-report=html
```

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| RUNNINGHUB_API_KEY | RunningHub API密钥 | （空） |
| SECRET_KEY | JWT签名密钥 | dev-secret-key... |
| DATABASE_URL | 数据库连接 | sqlite:///./data/... |
| MINIO_ENDPOINT | MinIO地址 | localhost:9000 |
| MINIO_ACCESS_KEY | MinIO访问密钥 | minioadmin |
| MINIO_SECRET_KEY | MinIO密钥 | minioadmin |
| MINIO_BUCKET | MinIO桶名 | aigc-platform |

## 许可证

MIT License

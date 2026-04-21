#!/bin/bash
# ============================================================
#   AIGC 视频生成平台 - 一键启动（原生版，无需 Docker）
#   用法: chmod +x scripts/start-native.sh && scripts/start-native.sh
# ============================================================

set -e
cd "$(dirname "$0")/.."

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo ""
echo "  ╔══════════════════════════════════════════╗"
echo "  ║     AIGC 视频生成平台 - 一键启动         ║"
echo "  ╚══════════════════════════════════════════╝"
echo ""

# ==================== 1. 检查环境 ====================

echo -e "${GREEN}[1/5]${NC} 检查运行环境..."

if ! command -v python3 &> /dev/null; then
    echo -e "      ${RED}[X] 未找到 Python3，请安装 Python 3.10+${NC}"
    exit 1
fi
echo -e "      ${GREEN}[OK]${NC} Python $(python3 --version 2>&1 | awk '{print $2}')"

if ! command -v node &> /dev/null; then
    echo -e "      ${RED}[X] 未找到 Node.js，请安装 Node.js 18+${NC}"
    exit 1
fi
echo -e "      ${GREEN}[OK]${NC} Node.js $(node --version)"

if ! command -v npm &> /dev/null; then
    echo -e "      ${RED}[X] 未找到 npm${NC}"
    exit 1
fi
echo -e "      ${GREEN}[OK]${NC} npm"
echo ""

# ==================== 2. 检查配置 ====================

echo -e "${GREEN}[2/5]${NC} 检查配置文件..."
if [ ! -f .env ]; then
    cp .env.example .env 2>/dev/null || true
    if [ ! -f .env ]; then
        cat > .env << 'ENVEOF'
RUNNINGHUB_API_KEY=
SECRET_KEY=dev-secret-key-123
DATABASE_URL=sqlite:///./data/aigc_platform.db
RUNNINGHUB_BASE_URL=https://www.runninghub.cn
RUNNINGHUB_CHARACTER_APP_ID=2035617273355964417
RUNNINGHUB_MOTION_APP_ID=2042597204287819777
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET=aigc-platform
ENVEOF
    fi
    echo -e "      ${GREEN}[OK]${NC} 已创建 .env"
    echo -e "      ${YELLOW}[!]${NC} 提示: 请编辑 .env 填入 RunningHub API Key"
else
    echo -e "      ${GREEN}[OK]${NC} .env 已存在"
fi
echo ""

# ==================== 3. 安装依赖 ====================

echo -e "${GREEN}[3/5]${NC} 检查依赖..."

# 后端
if [ ! -d "aigc-server/.venv" ]; then
    echo "      安装后端 Python 依赖..."
    python3 -m venv aigc-server/.venv
    source aigc-server/.venv/bin/activate
    pip install -r aigc-server/requirements.txt --quiet
    deactivate
    echo -e "      ${GREEN}[OK]${NC} 后端依赖安装完成"
else
    echo -e "      ${GREEN}[OK]${NC} 后端依赖已安装"
fi

# 前端
if [ ! -d "aigc-web/node_modules" ]; then
    echo "      安装前端 Node.js 依赖..."
    cd aigc-web && npm install --silent && cd ..
    echo -e "      ${GREEN}[OK]${NC} 前端依赖安装完成"
else
    echo -e "      ${GREEN}[OK]${NC} 前端依赖已安装"
fi
echo ""

# ==================== 4. 启动服务 ====================

echo -e "${GREEN}[4/5]${NC} 启动服务..."
mkdir -p aigc-server/data

# 加载 .env
export $(grep -v '^#' .env | grep -v '^$' | xargs)
export DATABASE_URL="${DATABASE_URL:-sqlite:///./data/aigc_platform.db}"
export SECRET_KEY="${SECRET_KEY:-dev-secret-key-123}"

# 启动后端
echo "      启动后端 API (端口 8000)..."
source aigc-server/.venv/bin/activate
cd aigc-server
python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
cd ..
deactivate

sleep 2

# 启动前端
echo "      启动前端页面 (端口 3000)..."
cd aigc-web
NEXT_PUBLIC_API_URL=http://localhost:8000 npx next dev -H 0.0.0.0 -p 3000 &
FRONTEND_PID=$!
cd ..

sleep 3
echo ""

# ==================== 5. 完成 ====================

echo -e "${GREEN}[5/5]${NC} 启动完成!"
echo ""
echo "  ╔══════════════════════════════════════════╗"
echo "  ║                                          ║"
echo "  ║   前端页面:  http://localhost:3000       ║"
echo "  ║   后端API:   http://localhost:8000       ║"
echo "  ║   API文档:   http://localhost:8000/docs  ║"
echo "  ║                                          ║"
echo "  ╚══════════════════════════════════════════╝"
echo ""
echo "  按 Ctrl+C 停止所有服务"
echo ""

# 清理函数
cleanup() {
    echo ""
    echo "  正在停止服务..."
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    echo "  已停止。"
    exit 0
}

trap cleanup SIGINT SIGTERM

# 等待
wait

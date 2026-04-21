#!/bin/bash
set -e

echo "=========================================="
echo "  AIGC 视频生成平台 - 一键启动"
echo "=========================================="

# 检查 Docker
if ! command -v docker &> /dev/null; then
    echo "错误: 未安装 Docker，请先安装 Docker"
    exit 1
fi

if ! docker compose version &> /dev/null; then
    echo "错误: 未安装 Docker Compose，请先安装"
    exit 1
fi

# 检查 .env 文件
if [ ! -f .env ]; then
    echo "创建 .env 文件..."
    cat > .env << 'EOF'
# RunningHub API Key（必填，在 https://www.runninghub.cn 获取）
RUNNINGHUB_API_KEY=

# JWT 密钥（生产环境请修改）
SECRET_KEY=dev-secret-key-change-in-production
EOF
    echo "请编辑 .env 文件，填入您的 RunningHub API Key"
fi

# 检查 RUNNINGHUB_API_KEY
if grep -q "^RUNNINGHUB_API_KEY=$" .env || ! grep -q "RUNNINGHUB_API_KEY=." .env; then
    echo "警告: RUNNINGHUB_API_KEY 未设置，生成功能将不可用"
    echo "请编辑 .env 文件填入 API Key 后重新启动"
fi

echo ""
echo "启动服务..."
docker compose up -d --build

echo ""
echo "等待服务启动..."
sleep 5

echo ""
echo "=========================================="
echo "  启动完成！"
echo "=========================================="
echo "  前端地址: http://localhost:3000"
echo "  后端API:  http://localhost:8000"
echo "  API文档:  http://localhost:8000/docs"
echo "  MinIO:    http://localhost:9001"
echo "=========================================="
echo ""
echo "常用命令:"
echo "  查看日志: docker compose logs -f"
echo "  停止服务: docker compose down"
echo "  重启服务: docker compose restart"

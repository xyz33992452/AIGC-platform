@echo off
chcp 65001 >nul 2>&1
title AIGC 视频生成平台 (Docker)
color 0A

echo.
echo  ╔══════════════════════════════════════════╗
echo  ║   AIGC 视频生成平台 - Docker 一键启动    ║
echo  ╚══════════════════════════════════════════╝
echo.

:: 检查 Docker
where docker >nul 2>nul
if %errorlevel% neq 0 (
    echo  [X] 未找到 Docker
    echo.
    echo  两种选择:
    echo    1. 安装 Docker Desktop: https://www.docker.com/products/docker-desktop/
    echo    2. 使用原生启动（不需要Docker）: 双击 scripts\start-native.bat
    echo.
    pause
    exit /b 1
)

if not docker info >nul 2>nul (
    echo  [X] Docker 未运行，请先启动 Docker Desktop
    pause
    exit /b 1
)

echo  [OK] Docker 已就绪
echo.

:: 检查 .env
if not exist .env (
    echo  创建 .env 配置文件...
    copy .env.example .env >nul 2>nul
    echo  [OK] 已创建 .env
    echo  [!] 提示: 请编辑 .env 填入 RunningHub API Key
    echo.
)

:: 启动
echo  正在构建并启动服务（首次可能需要几分钟）...
echo.
docker compose up -d --build

echo.
echo  等待服务就绪...
timeout /t 5 /nobreak >nul

echo.
echo  ╔══════════════════════════════════════════╗
echo  ║                                          ║
echo  ║   前端页面:  http://localhost:3000       ║
echo  ║   后端API:   http://localhost:8000       ║
echo  ║   API文档:   http://localhost:8000/docs  ║
echo  ║   MinIO控制台: http://localhost:9001     ║
echo  ║                                          ║
echo  ╚══════════════════════════════════════════╝
echo.
echo  常用命令:
echo    查看日志:  docker compose logs -f
echo    停止服务:  docker compose down
echo    重启服务:  docker compose restart
echo.
pause

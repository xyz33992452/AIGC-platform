@echo off
chcp 65001 >nul 2>&1
title AIGC 视频生成平台
color 0A

set "PROJECT_ROOT=%~dp0.."
cd /d "%PROJECT_ROOT%"

echo.
echo  ╔══════════════════════════════════════════════╗
echo  ║       AIGC 视频生成平台 - 启动管理器          ║
echo  ╚══════════════════════════════════════════════╝
echo.

:: ==================== 检查运行环境 ====================

echo [1/4] 检查运行环境...

:: 检查 Python
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo       [X] 未找到 Python，请安装 Python 3.10+
    echo       下载: https://www.python.org/downloads/
    goto :fail
)
for /f "tokens=2 delims= " %%v in ('python --version 2^>^&1') do set PYTHON_VER=%%v
echo       [OK] Python %PYTHON_VER%

:: 检查 Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo       [X] 未找到 Node.js，请安装 Node.js 18+
    echo       下载: https://nodejs.org/
    goto :fail
)
for /f "tokens=1 delims=v" %%v in ('node --version 2^>^&1') do set NODE_VER=%%v
echo       [OK] Node.js %NODE_VER%

echo.

:: ==================== 检查端口状态 ====================

echo [2/4] 检查端口状态...

set BACKEND_RUNNING=0
set FRONTEND_RUNNING=0

:: 检测后端端口 8000
netstat -ano | findstr ":8000.*LISTENING" >nul 2>nul
if %errorlevel% equ 0 (
    set BACKEND_RUNNING=1
    echo       [!] 后端端口 8000 已被占用（服务可能已运行）
)

:: 检测前端端口 3000
netstat -ano | findstr ":3000.*LISTENING" >nul 2>nul
if %errorlevel% equ 0 (
    set FRONTEND_RUNNING=1
    echo       [!] 前端端口 3000 已被占用（服务可能已运行）
)

:: 如果两个端口都在使用，询问是否重启
if %BACKEND_RUNNING% equ 1 (
    if %FRONTEND_RUNNING% equ 1 (
        echo.
        echo       检测到服务可能已在运行中。
        echo.
        set /p RESTART_CHOICE="       是否重启所有服务？(Y/N/Q): "
        if /i "%RESTART_CHOICE%"=="Q" goto :eof
        if /i "%RESTART_CHOICE%"=="Y" (
            echo.
            echo       正在停止现有服务...
            call :stop_services
            echo       服务已停止，即将重新启动...
            timeout /t 2 /nobreak >nul
        ) else (
            echo.
            echo       保持现有服务运行，跳过启动...
            goto :show_status
        )
    )
)

echo.

:: ==================== 加载配置文件 ====================

echo [3/4] 加载配置文件...

:: 加载项目根目录 .env
if exist ".env" (
    echo       [OK] 已加载 .env 配置
) else (
    echo       [!] 未找到 .env，使用默认配置
)

:: 确保后端数据目录存在
if not exist "aigc-server\data" mkdir "aigc-server\data"

:: 确保依赖已安装
if not exist "aigc-server\.venv" (
    echo       安装后端依赖（首次需要几分钟）...
    cd aigc-server
    python -m venv .venv
    call .venv\Scripts\activate.bat
    pip install -r requirements.txt --quiet
    cd ..
)

if not exist "aigc-web\node_modules" (
    echo       安装前端依赖（首次需要几分钟）...
    cd aigc-web
    call npm install --silent
    cd ..
)

echo.

:: ==================== 启动服务 ====================

echo [4/4] 启动服务...
echo.

:: 设置环境变量（从 .env 加载或使用默认值）
set "DATABASE_URL=sqlite:///./data/aigc_platform.db"
set "SECRET_KEY=dev-secret-key-123"
set "RUNNINGHUB_BASE_URL=https://www.runninghub.cn"
set "RUNNINGHUB_CHARACTER_APP_ID=2035617273355964417"
set "RUNNINGHUB_MOTION_APP_ID=2042597204287819777"
set "MINIO_ENDPOINT=localhost:9000"
set "MINIO_ACCESS_KEY=minioadmin"
set "MINIO_SECRET_KEY=minioadmin"
set "MINIO_BUCKET=aigc-platform"

:: 从 .env 文件读取实际配置（覆盖默认值）
if exist ".env" (
    for /f "usebackq tokens=1,* delims==" %%a in (".env") do (
        set "%%a=%%b"
    )
)

:: 启动后端 API（如果端口未被占用）
if %BACKEND_RUNNING% equ 0 (
    echo       启动后端 API (端口 8000)...
    start "AIGC-Backend-API" cmd /k "cd /d %PROJECT_ROOT%\aigc-server && call .venv\Scripts\activate.bat && set DATABASE_URL=%DATABASE_URL% && set SECRET_KEY=%SECRET_KEY% && set RUNNINGHUB_API_KEY=%RUNNINGHUB_API_KEY% && set RUNNINGHUB_BASE_URL=%RUNNINGHUB_BASE_URL% && set RUNNINGHUB_CHARACTER_APP_ID=%RUNNINGHUB_CHARACTER_APP_ID% && set RUNNINGHUB_MOTION_APP_ID=%RUNNINGHUB_MOTION_APP_ID% && set MINIO_ENDPOINT=%MINIO_ENDPOINT% && set MINIO_ACCESS_KEY=%MINIO_ACCESS_KEY% && set MINIO_SECRET_KEY=%MINIO_SECRET_KEY% && set MINIO_BUCKET=%MINIO_BUCKET% && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"
    timeout /t 3 /nobreak >nul
)

:: 启动 Huey Worker（异步任务处理）
if %BACKEND_RUNNING% equ 0 (
    echo       启动任务队列 Worker...
    start "AIGC-Huey-Worker" /min cmd /k "cd /d %PROJECT_ROOT%\aigc-server && call .venv\Scripts\activate.bat && set DATABASE_URL=%DATABASE_URL% && set SECRET_KEY=%SECRET_KEY% && set RUNNINGHUB_API_KEY=%RUNNINGHUB_API_KEY% && set RUNNINGHUB_BASE_URL=%RUNNINGHUB_BASE_URL% && set RUNNINGHUB_CHARACTER_APP_ID=%RUNNINGHUB_CHARACTER_APP_ID% && set RUNNINGHUB_MOTION_APP_ID=%RUNNINGHUB_MOTION_APP_ID% && set MINIO_ENDPOINT=%MINIO_ENDPOINT% && set MINIO_ACCESS_KEY=%MINIO_ACCESS_KEY% && set MINIO_SECRET_KEY=%MINIO_SECRET_KEY% && set MINIO_BUCKET=%MINIO_BUCKET% && python -m huey_consumer app.tasks.huey_app -w 2 -k thread"
)

:: 启动前端（如果端口未被占用）
if %FRONTEND_RUNNING% equ 0 (
    echo       启动前端页面 (端口 3000)...
    start "AIGC-Frontend" cmd /k "cd /d %PROJECT_ROOT%\aigc-web && set NEXT_PUBLIC_API_URL=http://localhost:8000 && npx next dev -H 0.0.0.0 -p 3000"
    timeout /t 5 /nobreak >nul
)

echo.

:: ==================== 显示状态 ====================

:show_status
echo  ╔══════════════════════════════════════════════╗
echo  ║              服务状态                          ║
echo  ╚══════════════════════════════════════════════╝
echo.

:: 检测后端状态
curl -s http://localhost:8000/docs >nul 2>nul
if %errorlevel% equ 0 (
    echo       后端 API:  [OK] http://localhost:8000
) else (
    echo       后端 API:  [--] 正在启动...
)

:: 检测前端状态
curl -s http://localhost:3000 >nul 2>nul
if %errorlevel% equ 0 (
    echo       前端页面:  [OK] http://localhost:3000
) else (
    echo       前端页面:  [--] 正在启动...
)

echo       API 文档:  http://localhost:8000/docs
echo.
echo  ╔══════════════════════════════════════════════╗
echo  ║              提示                              ║
echo  ╚══════════════════════════════════════════════╝
echo.
echo       - 关闭对应窗口即可停止服务
echo       - 如需完全停止，运行: scripts\stop-native.bat
echo       - 如需配置 API Key，编辑根目录 .env 文件
echo.

pause
goto :eof

:: ==================== 停止服务子程序 ====================

:stop_services
:: 停止后端相关进程
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8000.*LISTENING"') do (
    taskkill /F /PID %%a >nul 2>nul
)
:: 停止前端进程
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000.*LISTENING"') do (
    taskkill /F /PID %%a >nul 2>nul
)
:: 停止 Huey Worker（通过窗口标题）
taskkill /FI "WINDOWTITLE eq AIGC-Huey-Worker*" >nul 2>nul
:: 停止所有 AIGC 相关窗口
taskkill /FI "WINDOWTITLE eq AIGC-*" >nul 2>nul
timeout /t 2 /nobreak >nul
goto :eof

:: ==================== 失败处理 ====================

:fail
echo.
echo  启动失败，请安装缺失的依赖后重试。
echo.
pause
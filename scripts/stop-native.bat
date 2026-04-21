@echo off
chcp 65001 >nul 2>&1
title AIGC - 停止服务
color 0C

echo.
echo  ╔══════════════════════════════════════════════╗
echo  ║       AIGC 视频生成平台 - 停止服务            ║
echo  ╚══════════════════════════════════════════════╝
echo.

echo [1/2] 检查运行中的服务...

set FOUND=0

:: 检测后端端口
netstat -ano | findstr ":8000.*LISTENING" >nul 2>nul
if %errorlevel% equ 0 (
    echo       [!] 后端 API 运行中 (端口 8000)
    set FOUND=1
)

:: 检测前端端口
netstat -ano | findstr ":3000.*LISTENING" >nul 2>nul
if %errorlevel% equ 0 (
    echo       [!] 前端页面运行中 (端口 3000)
    set FOUND=1
)

if %FOUND% equ 0 (
    echo       [OK] 未检测到运行中的服务
    echo.
    pause
    goto :eof
)

echo.
echo [2/2] 正在停止服务...

:: 停止端口 8000 相关进程
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8000.*LISTENING" 2^>nul') do (
    taskkill /F /PID %%a >nul 2>nul
    echo       已停止后端进程 PID %%a
)

:: 停止端口 3000 相关进程
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000.*LISTENING" 2^>nul') do (
    taskkill /F /PID %%a >nul 2>nul
    echo       已停止前端进程 PID %%a
)

:: 停止 Huey Worker
taskkill /FI "WINDOWTITLE eq AIGC-Huey-Worker*" >nul 2>nul
taskkill /FI "WINDOWTITLE eq AIGC-Backend*" >nul 2>nul
taskkill /FI "WINDOWTITLE eq AIGC-Frontend*" >nul 2>nul
echo       已停止所有 AIGC 相关窗口

timeout /t 2 /nobreak >nul

echo.
echo  ╔══════════════════════════════════════════════╗
echo  ║              服务已全部停止                    ║
echo  ╚══════════════════════════════════════════════╝
echo.

pause
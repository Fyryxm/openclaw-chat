@echo off
REM OpenClaw Chat 端口转发脚本
REM 需要管理员权限运行

echo === OpenClaw Chat 端口转发配置 ===
echo.

REM 获取 WSL IP
for /f "tokens=*" %%i in ('wsl hostname -I') do set WSL_IP=%%i

REM 去掉多余空格和 IP
for %%a in (%WSL_IP%) do set WSL_IP=%%a

echo WSL IP: %WSL_IP%
echo.

REM 删除旧规则（如果存在）
netsh interface portproxy delete v4tov4 protocol=tcp localport=18790 >nul 2>&1

REM 添加新规则
netsh interface portproxy add v4tov4 protocol=tcp localport=18790 listenaddress=0.0.0.0 connectport=18790 connectaddress=%WSL_IP%

echo 端口转发已配置:
echo   外部端口: 18790
echo   转发到 WSL: %WSL_IP%:18790
echo.

REM 配置防火墙
echo 配置防火墙...
netsh advfirewall firewall delete rule name="OpenClaw Chat" >nul 2>&1
netsh advfirewall firewall add rule name="OpenClaw Chat" dir=in action=allow protocol=tcp localport=18790

echo 防火墙规则已添加
echo.

REM 显示当前配置
echo === 当前端口转发规则 ===
netsh interface portproxy show all

echo.
echo 配置完成！
echo.
echo 手机访问地址: http://你的Windows IP:18790
echo.
pause
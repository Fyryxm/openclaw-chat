@echo off
REM 删除 OpenClaw Chat 端口转发

echo === 删除端口转发配置 ===
echo.

netsh interface portproxy delete v4tov4 protocol=tcp localport=18790
netsh advfirewall firewall delete rule name="OpenClaw Chat"

echo 已删除端口转发和防火墙规则
pause
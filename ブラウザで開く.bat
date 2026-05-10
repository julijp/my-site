@echo off
REM このバッチと同じフォルダの index.html を、既定のブラウザで開きます。
REM Cursor の「プレビュー」が使えないときの代替です。
chcp 65001 >nul
cd /d "%~dp0"
if not exist "index.html" (
  echo index.html が見つかりません。この bat と同じ場所に置いてください。
  pause
  exit /b 1
)
start "" "%~dp0index.html"

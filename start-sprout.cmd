@echo off
rem ============================================================
rem  Khoi chay web app Sprout - bam dup file nay de chay.
rem  Dong cua so den nay (hoac bam Ctrl+C) de tat app.
rem ============================================================
chcp 65001 >nul
title Sprout - web app
cd /d "%~dp0"
set PORT=3000

where node >nul 2>nul
if errorlevel 1 (
  echo [Loi] Chua cai Node.js. Tai ban LTS tai https://nodejs.org roi chay lai file nay.
  pause
  exit /b 1
)

rem Neu app da chay san o cong 3000 thi chi mo trinh duyet
netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul
if not errorlevel 1 (
  echo Sprout dang chay san - mo trinh duyet...
  start "" http://localhost:%PORT%
  timeout /t 3 >nul
  exit /b 0
)

if not exist "node_modules" (
  echo Lan dau chay: dang cai thu vien, mat vai phut...
  call npm install
  if errorlevel 1 (
    echo [Loi] Cai thu vien that bai. Kiem tra mang Internet roi chay lai.
    pause
    exit /b 1
  )
)

echo.
echo  Sprout dang khoi dong tai http://localhost:%PORT%
echo  Tai khoan demo: demo@sprout.vn / sprout
echo  Trinh duyet se tu mo sau vai giay. Dong cua so nay de tat app.
echo.

rem Mo trinh duyet sau 6 giay (cho may chu khoi dong xong)
start "" /b cmd /c "timeout /t 6 >nul & start "" http://localhost:%PORT%"

call npm run dev -- --port %PORT%
pause

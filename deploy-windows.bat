@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo  우리집: 아직 서버에 안 올라간 변경을 한 번에 올려요
echo ============================================
echo.

where git >nul 2>nul
if errorlevel 1 ( echo git 이 필요해요. https://git-scm.com 에서 설치한 뒤 다시 실행해 주세요. & pause & exit /b 1 )

set FLY=
where fly >nul 2>nul && set FLY=fly
if "%FLY%"=="" ( where flyctl >nul 2>nul && set FLY=flyctl )
if "%FLY%"=="" (
  echo Fly 도구가 없어요. PowerShell 을 열어서 아래 한 줄을 실행한 뒤, 이 파일을 다시 눌러 주세요.
  echo.
  echo   iwr https://fly.io/install.ps1 -useb ^| iex
  echo.
  pause
  exit /b 1
)

echo [1/4] Fly 로그인 확인...
%FLY% auth whoami >nul 2>nul
if errorlevel 1 (
  echo 로그인 창이 열려요. 로그인한 뒤 돌아와 주세요.
  %FLY% auth login
  if errorlevel 1 ( echo 로그인에 실패했어요. & pause & exit /b 1 )
)

echo.
echo [2/4] 최신 변경 가져오기(지금까지 만든 것을 전부 모아요)...
for /f "delims=" %%b in ('git rev-parse --abbrev-ref HEAD') do set BRANCH=%%b
echo 브랜치: %BRANCH%
git pull --ff-only origin %BRANCH%
if errorlevel 1 (
  echo.
  echo 가져오기에 실패했어요. 이 폴더에 고치다 만 파일이 있거나 브랜치가 달라서일 수 있어요.
  echo 위 메시지를 그대로 알려 주세요.
  pause
  exit /b 1
)

echo.
echo [3/4] 서버 점검(빠른 테스트)...
if exist node_modules (
  call npm test
  if errorlevel 1 (
    echo 테스트가 실패했어요. 그래도 올릴까요? 올리지 않으려면 지금 이 창을 닫아 주세요.
    pause
  )
) else (
  echo node_modules 가 없어서 테스트는 건너뛰어요.
)

echo.
echo [4/4] 서버에 올리는 중... (몇 분 걸려요)
%FLY% deploy --remote-only -a lovefamily
if errorlevel 1 ( echo. & echo 배포에 실패했어요. 위 메시지를 알려 주세요. & pause & exit /b 1 )

echo.
echo 끝났어요! 폰과 거실 화면에서 설정 맨 아래 [새로고침]을 한두 번 눌러 주세요.
pause

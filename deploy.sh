#!/usr/bin/env bash
# 우리집: 아직 서버에 안 올라간 변경을 한 번에 올린다(맥·리눅스). 윈도우는 deploy-windows.bat 을 쓰세요.
set -euo pipefail
cd "$(dirname "$0")"

command -v git >/dev/null || { echo "git 이 필요해요."; exit 1; }
FLY="$(command -v fly || command -v flyctl || true)"
if [ -z "$FLY" ]; then
  echo "Fly 도구가 없어요. 설치: curl -L https://fly.io/install.sh | sh"; exit 1
fi

echo "[1/4] Fly 로그인 확인"
"$FLY" auth whoami >/dev/null 2>&1 || "$FLY" auth login

echo "[2/4] 최신 변경 가져오기"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
echo "브랜치: $BRANCH"
git pull --ff-only origin "$BRANCH"

echo "[3/4] 서버 점검(빠른 테스트)"
if [ -d node_modules ]; then npm test || { echo "테스트가 실패했어요. 계속하려면 Enter, 멈추려면 Ctrl+C"; read -r _; }; else echo "node_modules 가 없어서 테스트는 건너뛰어요."; fi

echo "[4/4] 서버에 올리는 중(몇 분 걸려요)"
"$FLY" deploy --remote-only -a lovefamily
echo "끝났어요! 폰과 거실 화면에서 설정 맨 아래 [새로고침]을 한두 번 눌러 주세요."

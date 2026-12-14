#!/usr/bin/env bash
# 차곡 토스 보유 종목 동기화 설치(Ubuntu 서버). 비밀값은 물어보고 ~/.config/chagok/toss.env(권한 600)에만 저장.
# 쓰는 법: SHEET_URL=... SHEET_KEY=... bash setup.sh
set -euo pipefail
D=~/.config/chagok; mkdir -p "$D" ~/chagok; chmod 700 "$D"
curl -fsSL https://raw.githubusercontent.com/Syntech-3rror/4tune-2dy/main/server/toss_sync.py -o ~/chagok/toss_sync.py
if [ ! -f "$D/toss.env" ]; then
  read -rp "토스 Client Id: " CID; read -rsp "토스 Client Secret(입력이 안 보여요): " CSEC; echo
  umask 077
  printf 'TOSS_CLIENT_ID=%s\nTOSS_CLIENT_SECRET=%s\nSHEET_URL=%s\nSHEET_KEY=%s\n' "$CID" "$CSEC" "${SHEET_URL:?}" "${SHEET_KEY:?}" > "$D/toss.env"
fi
chmod 600 "$D/toss.env"
echo "== 이 서버의 공인 IP(토스 허용 IP에 등록할 값): $(curl -fsS https://api.ipify.org || echo 확인 실패)"
echo "== 시험 조회(시트엔 안 씀)"
python3 ~/chagok/toss_sync.py --dry-run | head -40 || echo "조회 실패: 허용 IP 등록과 키를 확인해 주세요"
# 매일 한국 시간 7:40(UTC 22:40)에 실행, 기록은 ~/chagok/sync.log
( crontab -l 2>/dev/null | grep -v toss_sync.py; echo "40 22 * * * /usr/bin/python3 $HOME/chagok/toss_sync.py >> $HOME/chagok/sync.log 2>&1" ) | crontab -
# 보안 업데이트 자동 설치
sudo apt-get -qq install -y unattended-upgrades >/dev/null 2>&1 || true
echo "== 설치 끝. 매일 아침 7:40에 시트 '보유 기록'에 씁니다."

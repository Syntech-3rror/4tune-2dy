# QQQ 이평선 적립 전략

QQQ 200일선·1000일선에 따라 QQQ·QLD·TQQQ로 나눠 매달 적립하는 전략의 오늘 매수 신호와 백테스트를 보여 주는 웹앱(PWA)이에요. 휴대폰에서 열고 **홈 화면에 추가**하면 앱처럼 쓸 수 있어요.

- 규칙: QQQ ≥ 200일선이면 QQQ, 1000일선 ≤ QQQ < 200일선이면 QLD, QQQ < 1000일선이면 TQQQ. QQQ 종가 신고가 날 QLD·TQQQ를 전부 QQQ로.
- 시세: GitHub Actions가 매일 한국 시간 아침 7시에 야후 파이낸스에서 받아 `data.json`을 갱신하고 다시 배포해요(`scripts/build_data.py`).
- 가계부 탭: 본인 구글 드라이브의 비공개 시트를 기기에서만 읽어 와요. 저장소에는 가계부 숫자가 없어요. 연결 방법은 [docs/google-sheet.md](docs/google-sheet.md).

과거 결과이고 세금·수수료·환율은 빠져 있어요. 투자 권유가 아니에요.

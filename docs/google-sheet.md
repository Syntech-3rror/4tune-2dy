# 가계부 구글시트 연결

가계부 숫자는 이 저장소에 올리지 않아요. 본인 구글 드라이브의 **비공개** 시트에 두고, 앱이 그 기기에서만 읽어 와요.

## 1. 시트에 Apps Script 붙이기
1. 가계부 시트를 열고 **확장 프로그램 → Apps Script**를 눌러요.
2. 기본 코드를 지우고 아래 코드를 붙여 넣은 뒤, `KEY` 값을 남이 짐작 못 할 긴 문자열로 바꿔요.
3. **배포 → 새 배포 → 유형: 웹 앱**
   - 다음 사용자 인증 정보로 실행: **나**
   - 액세스 권한이 있는 사용자: **모든 사용자** (키가 맞아야만 데이터가 나가요)
4. 권한 허용 뒤 나오는 **웹 앱 URL**(`https://script.google.com/macros/s/…/exec`)을 복사해요.

```js
// 가계부 (QQQ 앱 연결) 시트를 4tune-2dy 앱으로 보내는 웹 앱. 시트는 읽기만 해요.
const KEY = '여기에-긴-비밀-문자열';
const SHEET_ID = '가계부-시트-ID(주소의 /d/ 와 /edit 사이)';

function doGet(e) {
  if (!e || !e.parameter || e.parameter.key !== KEY) return out({ error: 'unauthorized' });
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const tz = ss.getSpreadsheetTimeZone();
  const sheets = ss.getSheets()
    .filter(s => !s.isSheetHidden() && !s.getName().startsWith('_'))
    .map(s => ({
      name: s.getName(),
      values: s.getDataRange().getValues().map(r => r.map(v =>
        v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : v)),
    }));
  return out({ title: ss.getName(), updated: new Date().toISOString(), sheets });
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// 편집기에서 이 함수를 한 번 실행하면 권한 허용 창이 떠요.
function test() { Logger.log(doGet({ parameter: { key: KEY } }).getContent().slice(0, 300)); }
```

## 2. 앱에 연결
앱의 **가계부** 탭 → 연결 설정에 웹 앱 URL과 KEY를 넣고 **연결**. 또는 `https://syntech-3rror.github.io/4tune-2dy/#budget?u=<URL 인코딩한 웹 앱 URL>&k=<KEY>` 링크를 한 번 열면 자동으로 저장돼요(# 뒤는 서버로 전송되지 않음). 둘 다 그 기기 브라우저에만 저장돼요.

## 코드를 바꾼 뒤 다시 배포
배포 → 배포 관리 → 연필(수정) → 버전: **새 버전** → 배포. 웹 앱 주소는 그대로라 앱 설정은 안 바꿔도 돼요.

## 시트 모양
- 앱이 알아보는 탭: `예산`(분류, 월 예산(원)), `지출`(날짜, 분류, 금액(원), 메모, 결제수단 — 뱅크샐러드 내보내기로 채움), `고정지출`(이름, 매월(일), 금액(원), 구분(지출/수입), 계좌), `목표`(목표, 시작(만원), 지금(만원), 목표(만원), 기한), `보유`(종목, 수량, 평가액(만원), 산 돈(만원), 계좌), `순자산`(날짜, 항목들…, 순자산), `월별 생활비`. 다른 탭은 표로 보여 줘요.
- `적립 계산` 탭 설정 줄 `표 끝`: 끝 열에 연-월(예: 2028-12)을 넣으면 자산 탭 '달마다 갚을 돈·투자할 돈' 표를 거기까지 보여 줘요. 없으면 2년 뒤 12월까지.
- `연말정산` 탭 설정 줄 `귀속`: 절세 열에 연도를 넣으면 그 해로 계산해요. 없으면 1~2월은 작년, 3월부터는 올해. 설정 줄 `세율`(%)이 없으면 16.5%로 쳐요.
- 탭마다 첫 줄은 제목, 첫 칸은 날짜나 월이에요. 숫자 칸은 앱에서 표와 그래프로 보여 줘요.
- 이름이 `_`로 시작하거나 숨긴 탭은 앱에 안 보내요(메모용).
- 시트를 고친 뒤 앱에서 **새로 불러오기**를 누르면 바로 반영돼요.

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
// 가계부 (QQQ 앱 연결) 시트를 4tune-2dy 앱과 주고받는 웹 앱 (v2: 앱에서 지출 입력·삭제)
// 바꾼 뒤: 배포 → 배포 관리 → 연필(수정) → 버전: 새 버전 → 배포. 주소는 그대로예요.
const KEY = '여기에-긴-비밀-문자열';
const SHEET_ID = '가계부-시트-ID(주소의 /d/ 와 /edit 사이)';
const SPEND = '지출';

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.key !== KEY) return out({ error: 'unauthorized' });
  const ss = SpreadsheetApp.openById(SHEET_ID);
  if (p.action === 'add') return out(addSpend(ss, p));
  if (p.action === 'delete') return out(deleteSpend(ss, p));
  return out(readAll(ss));
}

function readAll(ss) {
  const tz = ss.getSpreadsheetTimeZone();
  const sheets = ss.getSheets()
    .filter(s => !s.isSheetHidden() && !s.getName().startsWith('_'))
    .map(s => ({
      name: s.getName(),
      values: s.getDataRange().getValues().map(r => r.map(v =>
        v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : v)),
    }));
  return { title: ss.getName(), updated: new Date().toISOString(), sheets, version: 2 };
}

function addSpend(ss, p) {
  const amount = Number(String(p.amount || '').replace(/[^0-9.-]/g, ''));
  if (!p.date || !p.cat || !amount) return { error: '날짜, 분류, 금액이 필요해요' };
  const sh = ss.getSheetByName(SPEND);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    sh.appendRow([p.date, p.cat, amount, p.memo || '', p.pay || '']);
    return { ok: true, row: sh.getLastRow() };
  } finally { lock.releaseLock(); }
}

function deleteSpend(ss, p) {
  const sh = ss.getSheetByName(SPEND);
  const row = Number(p.row);
  if (!(row > 1) || row > sh.getLastRow()) return { error: '지울 줄이 없어요' };
  const tz = ss.getSpreadsheetTimeZone();
  const v = sh.getRange(row, 1, 1, 3).getValues()[0];
  const d = v[0] instanceof Date ? Utilities.formatDate(v[0], tz, 'yyyy-MM-dd') : String(v[0]);
  if (d !== p.date || Number(v[2]) !== Number(p.amount)) return { error: '시트가 바뀌어서 지우지 않았어요. 새로 불러온 뒤 다시 해 주세요' };
  sh.deleteRow(row);
  return { ok: true };
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// 편집기에서 한 번 실행하면 권한 허용 창이 떠요.
function test() { Logger.log(JSON.stringify(readAll(SpreadsheetApp.openById(SHEET_ID))).slice(0, 300)); }
```

## 2. 앱에 연결
앱의 **가계부** 탭 → 연결 설정에 웹 앱 URL과 KEY를 넣고 **연결**. 또는 `https://syntech-3rror.github.io/4tune-2dy/#budget?u=<URL 인코딩한 웹 앱 URL>&k=<KEY>` 링크를 한 번 열면 자동으로 저장돼요(# 뒤는 서버로 전송되지 않음). 둘 다 그 기기 브라우저에만 저장돼요.

## 코드를 바꾼 뒤 다시 배포
배포 → 배포 관리 → 연필(수정) → 버전: **새 버전** → 배포. 웹 앱 주소는 그대로라 앱 설정은 안 바꿔도 돼요.

## 시트 모양
- 앱이 알아보는 탭: `예산`(분류, 월 예산(원)), `지출`(날짜, 분류, 금액(원), 메모, 결제수단), `고정지출`(이름, 매월(일), 금액(원), 구분(지출/수입), 계좌), `목표`(목표, 시작(만원), 지금(만원), 목표(만원), 기한), `보유`(종목, 수량, 평가액(만원), 산 돈(만원), 계좌), `순자산`(날짜, 항목들…, 순자산), `월별 생활비`. 다른 탭은 표로 보여 줘요.
- 탭마다 첫 줄은 제목, 첫 칸은 날짜나 월이에요. 숫자 칸은 앱에서 표와 그래프로 보여 줘요.
- 이름이 `_`로 시작하거나 숨긴 탭은 앱에 안 보내요(메모용).
- 시트를 고친 뒤 앱에서 **새로 불러오기**를 누르면 바로 반영돼요.

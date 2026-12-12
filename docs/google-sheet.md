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
const KEY = '여기에-긴-비밀-문자열';

function doGet(e) {
  if (!e || !e.parameter || e.parameter.key !== KEY) return out({ error: 'unauthorized' });
  const ss = SpreadsheetApp.getActive();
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
```

## 2. 앱에 연결
앱의 **가계부** 탭 → 연결 설정에 웹 앱 URL과 KEY를 넣고 **연결**. 또는 `https://syntech-3rror.github.io/4tune-2dy/#budget?u=<URL 인코딩한 웹 앱 URL>&k=<KEY>` 링크를 한 번 열면 자동으로 저장돼요(# 뒤는 서버로 전송되지 않음). 둘 다 그 기기 브라우저에만 저장돼요.

## 시트 모양
- 탭마다 첫 줄은 제목, 첫 칸은 날짜나 월이에요. 숫자 칸은 앱에서 표와 그래프로 보여 줘요.
- 이름이 `_`로 시작하거나 숨긴 탭은 앱에 안 보내요(메모용).
- 시트를 고친 뒤 앱에서 **새로 불러오기**를 누르면 바로 반영돼요.

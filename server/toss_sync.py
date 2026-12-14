#!/usr/bin/env python3
"""토스증권 Open API(조회 전용)로 보유 종목을 읽어 가계부 시트 '보유 기록' 탭에 하루 한 번 쓴다.

- 고정 IP 서버에서 cron으로 실행(토스 '허용 IP'에 그 IP를 등록해야 함).
- 비밀값은 이 파일에 없다. ~/.config/chagok/toss.env (권한 600)에서 읽는다:
    TOSS_CLIENT_ID, TOSS_CLIENT_SECRET, SHEET_URL(Apps Script 웹앱), SHEET_KEY
- 부르는 토스 API: POST /oauth2/token, GET /api/v1/accounts, GET /api/v1/holdings 뿐(주문 API는 쓰지 않음).
- 원화 원금: 미국 주식은 API가 달러 매입금액만 주므로, 전날 API 줄의 원화 원금에 '늘어난 달러 매입금액 × 오늘 환율'을 더해 이어 간다.
  처음엔 뱅샐 '보유 기록'의 최신 원화 원금 + 그 뒤 '주식모으기' 회차 금액으로 시작. 팔아서 줄면 같은 비율로 줄인다.
쓰는 법: python3 toss_sync.py [--dry-run]
"""
import datetime as dt
import json
import os
import sys
import urllib.parse
import urllib.request

API = "https://openapi.tossinvest.com"
CONF = os.path.expanduser("~/.config/chagok/toss.env")
UA = {"User-Agent": "chagok-toss-sync/1.0"}
ALIAS = {"엔비디아": "NVDA", "S&P 500 뱅가드 ETF": "VOO"}
KST = dt.timezone(dt.timedelta(hours=9))


def conf():
    c = {}
    for ln in open(CONF, encoding="utf-8"):
        if "=" in ln and not ln.lstrip().startswith("#"):
            k, v = ln.split("=", 1)
            c[k.strip()] = v.strip().strip('"').strip("'")
    return c


def req(url, data=None, headers=None, method=None):
    h = {**UA, "Accept": "application/json", **(headers or {})}
    r = urllib.request.Request(url, data=data, headers=h, method=method)
    with urllib.request.urlopen(r, timeout=60) as f:
        return json.load(f)


def unwrap(j):
    return j.get("result", j) if isinstance(j, dict) else j


def toss(c):
    tok = req(API + "/oauth2/token", urllib.parse.urlencode({
        "grant_type": "client_credentials", "client_id": c["TOSS_CLIENT_ID"], "client_secret": c["TOSS_CLIENT_SECRET"]}).encode(),
        {"Content-Type": "application/x-www-form-urlencoded"})["access_token"]
    auth = {"Authorization": "Bearer " + tok}
    accs = unwrap(req(API + "/api/v1/accounts", headers=auth))
    accs = accs.get("accounts", accs.get("items", [])) if isinstance(accs, dict) else accs
    acc = next((a for a in accs if a.get("accountType") in (None, "BROKERAGE")), accs[0])
    h = unwrap(req(API + "/api/v1/holdings", headers={**auth, "X-Tossinvest-Account": str(acc["accountSeq"])}))
    return h.get("items", []) if isinstance(h, dict) else h


def fx_krw():
    j = req("https://query1.finance.yahoo.com/v8/finance/chart/KRW=X?range=1d&interval=1d")
    return float(j["chart"]["result"][0]["meta"]["regularMarketPrice"])


def f(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return float("nan")


def sheet(c):
    j = req(c["SHEET_URL"] + "?" + urllib.parse.urlencode({"key": c["SHEET_KEY"]}))
    return {s["name"]: s["values"] for s in j.get("sheets", [])}


def colidx(head, word):
    return next((i for i, h in enumerate(head) if word in str(h)), -1)


def stack_since(S, sym, since, today):
    """'주식모으기' 탭의 토스 매일 회차(평일) 금액 합: since ≤ d < today"""
    t = S.get("주식모으기") or []
    if not t:
        return 0
    hd = t[0]
    si, pi, ai, mi = colidx(hd, "종목"), colidx(hd, "주기"), colidx(hd, "금액"), colidx(hd, "메모")
    tot = 0
    for r in t[1:]:
        if str(r[si]).strip().upper() != sym or str(r[pi]).strip() not in ("", "매일") or "토스" not in str(r[mi] if mi >= 0 else "토스"):
            continue
        d = since
        while d < today:
            if d.weekday() < 5:
                tot += f(r[ai]) if f(r[ai]) == f(r[ai]) else 0
            d += dt.timedelta(days=1)
    return tot


def main():
    dry = "--dry-run" in sys.argv
    c = conf()
    today = dt.datetime.now(KST).date()
    items = toss(c)
    fx = fx_krw()
    S = sheet(c)
    rec = S.get("보유 기록") or [[]]
    hd = rec[0]
    di, bi, si, ci, qi, ui, oi = (colidx(hd, w) for w in ("날짜", "증권", "종목", "원금", "수량", "매입(", "출처"))
    prev_api, prev_bs = {}, {}
    for r in rec[1:]:
        g = lambda i: r[i] if 0 <= i < len(r) else ""
        d = str(g(di))[:10]
        if not d or d >= today.isoformat() or "토스" not in str(g(bi)):
            continue
        sym = ALIAS.get(str(g(si)).strip(), str(g(si)).strip().upper())
        box = prev_api if str(g(oi)) == "API" else prev_bs
        if sym not in box or box[sym]["d"] <= d:
            box[sym] = {"d": d, "krw": f(g(ci)), "usd": f(g(ui))}
    rows = []
    for it in items:
        sym = str(it.get("symbol", "")).upper()
        qty = f(it.get("quantity"))
        mv = it.get("marketValue") or {}
        buy, amt = f(mv.get("purchaseAmount")), f(mv.get("amount"))
        cur = str(it.get("currency", "USD")).upper()
        if not sym or not qty == qty or qty <= 0:
            continue
        if cur == "KRW":
            cost, val = buy, amt
        else:
            val = amt * fx
            p = prev_api.get(sym)
            if p and p["krw"] == p["krw"] and p["usd"] == p["usd"] and p["usd"] > 0:
                cost = p["krw"] + (buy - p["usd"]) * fx if buy >= p["usd"] else p["krw"] * buy / p["usd"]
            elif sym in prev_bs and prev_bs[sym]["krw"] == prev_bs[sym]["krw"]:
                cost = prev_bs[sym]["krw"] + stack_since(S, sym, dt.date.fromisoformat(prev_bs[sym]["d"]), today)
            else:
                cost = buy * fx
        rows.append([today.isoformat(), "토스증권", sym, round(cost), round(val), qty, f(it.get("averagePurchasePrice")), buy, "API"])
    out = {"date": today.isoformat(), "fx": fx, "rows": rows}
    if dry:
        print(json.dumps(out, ensure_ascii=False, indent=1))
        return
    if not rows:
        print("보유 종목이 비어 있어 시트에 쓰지 않음", file=sys.stderr)
        return
    r = req(c["SHEET_URL"], json.dumps({"key": c["SHEET_KEY"], "action": "holdings", **out}).encode(),
            {"Content-Type": "application/json"}, "POST")
    print(dt.datetime.now(KST).isoformat(timespec="minutes"), len(rows), "종목", r)


if __name__ == "__main__":
    main()

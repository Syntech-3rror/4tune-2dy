"""야후 파이낸스에서 QQQ·QLD·TQQQ·^NDX 일별 시세를 받아 data.json을 만든다.

열: d(날짜), px(QQQ 종가, 신호용), m200, m1000(종가 이평선), rQ, rL2, rL3(하루 수익률, 수정주가 기준)
- QQQ 상장 전 종가·이평선은 ^NDX를 QQQ 상장일 비율로 이어 붙인다.
- QLD·TQQQ가 없던 기간은 배수 × QQQ 수익률 − 연 차감률/252 로 합성한다.
"""
import json
import sys
import time
import urllib.request

UA = {"User-Agent": "Mozilla/5.0 (compatible; qqq-ma-strategy/1.0)"}
DRAG2, DRAG3 = 0.0323, 0.0505
START = "1999-01-01"


def fetch(sym):
    url = (f"https://query1.finance.yahoo.com/v8/finance/chart/{sym.replace('^', '%5E')}"
           "?period1=0&period2=9999999999&interval=1d&events=div,split")
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                j = json.load(r)["chart"]["result"][0]
            break
        except Exception as e:  # noqa: BLE001
            if i == 3:
                raise
            print(f"{sym} 재시도: {e}", file=sys.stderr)
            time.sleep(5 * (i + 1))
    ts = j["timestamp"]
    q = j["indicators"]["quote"][0]["close"]
    adj = j["indicators"].get("adjclose", [{}])[0].get("adjclose") or q
    off = j["meta"].get("gmtoffset", -18000)
    out = {}
    for t, c, a in zip(ts, q, adj):
        if c is None or a is None:
            continue
        d = time.strftime("%Y-%m-%d", time.gmtime(t + off))
        out[d] = (c, a)
    return out, time.strftime("%Y-%m-%d", time.gmtime(j["meta"]["firstTradeDate"] + off))


def main(path):
    qqq, qqq_from = fetch("QQQ")
    ndx, _ = fetch("^NDX")
    qld, qld_from = fetch("QLD")
    tqqq, tqqq_from = fetch("TQQQ")
    qd = sorted(qqq)
    first = qd[0]
    k = qqq[first][0] / ndx[first][0]
    ka = qqq[first][1] / ndx[first][0]
    days = sorted(d for d in ndx if d < first) + qd
    px, adj = [], []
    for d in days:
        if d < first:
            px.append(ndx[d][0] * k)
            adj.append(ndx[d][0] * ka)
        else:
            px.append(qqq[d][0])
            adj.append(qqq[d][1])

    def ma(n, i):
        return sum(px[i - n + 1:i + 1]) / n

    rows = []
    for i, d in enumerate(days):
        if d < START or i < 1000:
            continue
        rq = adj[i] / adj[i - 1] - 1
        p = days[i - 1]
        r2 = qld[d][1] / qld[p][1] - 1 if d in qld and p in qld else 2 * rq - DRAG2 / 252
        r3 = tqqq[d][1] / tqqq[p][1] - 1 if d in tqqq and p in tqqq else 3 * rq - DRAG3 / 252
        rows.append([d, round(px[i], 3), round(ma(200, i), 3), round(ma(1000, i), 3),
                     round(rq, 6), round(r2, 6), round(r3, 6)])
    data = {
        "meta": {"qld_real_from": qld_from, "tqqq_real_from": tqqq_from, "qqq_real_from": qqq_from,
                 "drag2": DRAG2, "drag3": DRAG3, "last": rows[-1][0],
                 "updated": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())},
        "cols": ["d", "px", "m200", "m1000", "rQ", "rL2", "rL3"],
        "rows": rows,
    }
    with open(path, "w") as f:
        json.dump(data, f, separators=(",", ":"))
    print(f"{len(rows)}행, 마지막 {rows[-1]}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "data.json")

"""Rebuild results.json from observations.csv with the Python standard library (amounts in million yen)."""
import csv
import json
from collections import Counter
from pathlib import Path
from statistics import mean, median

HERE = Path(__file__).resolve().parent
TAXES = ["全体", "所得税", "法人税", "消費税", "その他"]
AMOUNTS = "当初予算 月報掲載予算 当年累計 前年同期累計 月報掲載前年通期 着地試算 当初予算差 決算 符号付き誤差".split()

def read_observations():
    with (HERE / "observations.csv").open(encoding="utf-8-sig", newline="") as stream:
        data = {}
        for row in csv.DictReader(stream):
            year, step = int(row["年度"]), int(row["期"])
            for name in AMOUNTS:
                row[name] = int(row[name]) if row[name] else None
            source_estimate = row["当初予算"] if step == 1 else (
                row["当年累計"] + row["月報掲載前年通期"] - row["前年同期累計"])
            assert row["着地試算"] == source_estimate
            assert row["当初予算差"] == source_estimate - row["当初予算"]
            actual = row["決算"]
            assert row["符号付き誤差"] == (None if actual is None else source_estimate - actual)
            group = data.setdefault(year, {}).setdefault(step, {})
            assert row["税目"] not in group and 1 <= step <= 13
            group[row["税目"]] = row
    for months in data.values():
        assert sorted(months) == list(range(1, max(months) + 1))
        for rows in months.values():
            assert set(rows) == set(TAXES)
            for name in AMOUNTS:
                amounts = [rows[tax][name] for tax in TAXES]
                if amounts[0] is None:
                    assert all(x is None for x in amounts)
                else:
                    assert amounts[0] == sum(amounts[1:])
    return data

def mae(rows, name):
    return mean(abs(r[name] - r["決算"]) for r in rows)

def scores(rows):
    up = [r for r in rows if r["決算"] > r["当初予算"]]
    down = [r for r in rows if r["決算"] < r["当初予算"]]
    worst = max(rows, key=lambda r: abs(r["符号付き誤差"]))
    official = [r for r in rows if r["公表日の根拠"] == "財務省掲載履歴"]
    return dict(n=len(rows), initial=mae(rows, "当初予算"), published=mae(rows, "月報掲載予算"),
                seasonal=mae(rows, "着地試算"), bias=mean(r["符号付き誤差"] for r in rows),
                wins=sum(abs(r["符号付き誤差"]) < abs(r["当初予算"] - r["決算"]) for r in rows),
                calls=sum(r["当初予算差"] != 0 for r in rows),
                up=sum(r["当初予算差"] > 0 for r in up), upYears=len(up),
                down=sum(r["当初予算差"] < 0 for r in down), downYears=len(down),
                worstYear=int(worst["年度"]), worstError=worst["符号付き誤差"],
                datedCount=len(official), datedSeasonal=mae(official, "着地試算"),
                datedInitial=mae(official, "当初予算"))

def historical_adjustment(data, year, step):
    # Omit the preceding FY even in months when its outturn is already available.
    years = range(year - 6, year - 1)
    if any(y not in data or step not in data[y] for y in years):
        return None
    errors = [data[y][step]["全体"]["符号付き誤差"] for y in years]
    return None if None in errors else -median(errors)

def build():
    data = read_observations()
    history = {}
    date_status = Counter()
    latest_year = max(data)
    latest_step = max(data[latest_year])
    complete = [y for y in sorted(data) if data[y][1]["全体"]["決算"] is not None]
    for y in complete:
        assert len(data[y]) == 13
    for y, months in sorted(data.items()):
        opening = months[1]["全体"]
        series = []
        for step, grouped in sorted(months.items()):
            r = grouped["全体"]
            assert r["当初予算"] == opening["当初予算"] and r["決算"] == opening["決算"]
            if y in complete:
                date_status[r["公表日の根拠"]] += 1
            series.append(dict(step=step, period=r["対象年月"], date=r["公表日"], dateStatus=r["公表日の根拠"],
                               value=r["着地試算"], gap=r["当初予算差"], source=r["月報PDF"]))
        history[y] = dict(budget=opening["当初予算"], actual=opening["決算"], months=series,
                          budgetSource=opening["当初予算説明PDF"], actualSource=opening["決算PDF"])
    latest_group = data[latest_year][latest_step]
    total = latest_group["全体"]
    by_tax = {t: dict(forecast=latest_group[t]["着地試算"], gap=latest_group[t]["当初予算差"])
              for t in TAXES[1:]}
    months = []
    for step in range(1, 14):
        rows = [data[y][step]["全体"] for y in complete]
        whole = scores(rows)
        taxes = {}
        for t in TAXES[1:]:
            tax_rows = [data[y][step][t] for y in complete]
            taxes[t] = dict(seasonal=mae(tax_rows, "着地試算"), initial=mae(tax_rows, "当初予算"))
        errors = []
        for y in complete:
            correction = historical_adjustment(data, y, step)
            if correction is None:
                continue
            error = data[y][step]["全体"]["符号付き誤差"]
            errors.append((y, abs(error), abs(error + correction)))
        rolling = dict(first=errors[0][0], last=errors[-1][0], n=len(errors),
                       seasonal=mean(e[1] for e in errors), adjusted=mean(e[2] for e in errors),
                       wins=sum(e[2] < e[1] for e in errors))
        months.append(dict(step=step, total=whole, taxes=taxes, rolling=rolling))
    latest = dict(year=latest_year, step=latest_step, date=total["公表日"], source=total["月報PDF"],
                  observed=total["当年累計"], priorTotal=total["月報掲載前年通期"], priorYtd=total["前年同期累計"],
                  correction=historical_adjustment(data, latest_year, latest_step), taxes=by_tax)
    return dict(latest=latest, first=complete[0], last=complete[-1], years=len(complete),
                dateStatus=dict(date_status), history=history, scores=months)

if __name__ == "__main__":
    payload = build()
    (HERE / "results.json").write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n",
                                       encoding="utf-8")

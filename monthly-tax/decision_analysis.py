"""Fiscal-year tax decisions, rebuilt from the monthly-vintage observations CSV.

Usage: python3 decision_analysis.py [INPUT_CSV] [OUTPUT_DIRECTORY]
Money fields are in millions of yen. A positive signed error is an overestimate.
"""
import argparse
import csv
import json
from collections import defaultdict
from fractions import Fraction
from math import ceil
from pathlib import Path
from statistics import mean

HERE = Path(__file__).resolve().parent
CLASSES = ("below", "within", "above")
TAXES = {"所得税": "income", "法人税": "corporate", "消費税": "consumption", "その他": "other"}
DATE_EVIDENCE = {
    "財務省掲載履歴": "MOF release history",
    "未照合": "unverified",
    "財務省履歴と不一致・同時期の外部報道": "contemporary reporting (differs from MOF history)",
}
THRESHOLD = 1_000_000
SENSITIVITY = (2_000_000, 3_000_000)
HISTORY = 8
LAG = 2
TARGET = Fraction(4, 5)
RANK = ceil((HISTORY + 1) * TARGET)


def read_cases(path):
    groups = defaultdict(dict)
    with path.open(encoding="utf-8-sig", newline="") as stream:
        for r in csv.DictReader(stream):
            key = int(r["年度"]), int(r["期"])
            tax = r["税目"]
            if tax in groups[key] or not 1 <= key[1] <= 13:
                raise ValueError(f"Invalid or duplicate period/tax: {key}, {tax}")
            groups[key][tax] = r
    cases = {}
    for (year, step), group in sorted(groups.items()):
        if set(group) != set(TAXES) | {"全体"}:
            raise ValueError(f"Missing or unknown tax category: {year}, {step}")
        total = group["全体"]
        budget = int(total["当初予算"])
        published = int(total["月報掲載予算"])
        forecast = int(total["着地試算"])
        actual = int(total["決算"]) if total["決算"] else None
        signed = {}
        for label, name in TAXES.items():
            tax = group[label]
            if bool(tax["決算"]) != (actual is not None):
                raise ValueError(f"Inconsistent settlement availability: {year}, {step}, {label}")
            signed[name] = int(tax["着地試算"]) - int(tax["決算"]) if actual is not None else None
        if actual is not None and sum(signed.values()) != forecast - actual:
            raise ValueError(f"Tax errors do not reconcile: {year}, {step}")
        if forecast - budget != int(total["当初予算差"]):
            raise ValueError(f"Budget gap does not reconcile: {year}, {step}")
        cases[year, step] = dict(
            year=year, step=step, month=total["対象年月"], releaseDate=total["公表日"],
            dateEvidence=total["公表日の根拠"], budget=budget, publishedBudget=published,
            forecast=forecast, actual=actual, forecastGap=forecast-budget,
            actualGap=None if actual is None else actual-budget,
            signedError=None if actual is None else forecast-actual, signedTaxes=signed,
            grossError=None if actual is None else sum(abs(e) for e in signed.values()),
            source=total["月報PDF"], outturnSource=total["決算PDF"])
    return cases


def classify(value, threshold=THRESHOLD):
    if value < -threshold:
        return "below"
    if value > threshold:
        return "above"
    return "within"


def estimate_interval(cases, case, center):
    last = case["year"] - LAG
    first = last - HISTORY + 1
    errors = []
    for y in range(first, last + 1):
        ref = cases.get((y, case["step"]))
        if ref is None or ref["actual"] is None:
            return None
        errors.append(abs(ref[center] - ref["actual"]))
    # The target rank is rounded up. With eight years, the 80% rule uses the maximum.
    radius = sorted(errors)[RANK - 1]
    return dict(low=case[center] - radius, high=case[center] + radius,
                radius=radius, firstCalibrationYear=first, lastCalibrationYear=last)


def classify_history(cases, threshold):
    matrix = [[0] * 3 for _ in CLASSES]
    for case in cases:
        actual = CLASSES.index(classify(case["actualGap"], threshold))
        forecast = CLASSES.index(classify(case["forecastGap"], threshold))
        matrix[actual][forecast] += 1

    def alarm(label):
        i = CLASSES.index(label)
        events = sum(matrix[i])
        hits = matrix[i][i]
        calls = sum(row[i] for row in matrix)
        return dict(events=events, calls=calls, hits=hits, falseAlarms=calls-hits, misses=events-hits)

    return dict(matrix=matrix, exact=sum(row[i] for i, row in enumerate(matrix)),
                alwaysWithin=sum(matrix[1]), alwaysAbove=sum(matrix[2]),
                above=alarm("above"), below=alarm("below"))


def interval_history(cases, key):
    usable = [c for c in cases if c[key] is not None]
    if not usable:
        return dict(n=0, hits=0, meanWidth=None, firstYear=None, lastYear=None)
    return dict(n=len(usable), hits=sum(c[key]["low"] <= c["actual"] <= c[key]["high"]
                                        for c in usable),
                meanWidth=mean(2 * c[key]["radius"] for c in usable),
                firstYear=min(c["year"] for c in usable), lastYear=max(c["year"] for c in usable))


def revised_history(cases):
    revised = [c for c in cases if c["publishedBudget"] != c["budget"]]
    if not revised:
        return dict(n=0, wins=0, ties=0, losses=0, forecastMae=None, budgetMae=None,
                    worstYear=None, worstExtraError=None)
    forecast_errors = [abs(c["signedError"]) for c in revised]
    budget_errors = [abs(c["publishedBudget"] - c["actual"]) for c in revised]
    extra = [f - b for f, b in zip(forecast_errors, budget_errors)]
    worst = max(range(len(extra)), key=extra.__getitem__)
    return dict(n=len(revised), wins=sum(d < 0 for d in extra), ties=extra.count(0),
                losses=sum(d > 0 for d in extra), forecastMae=mean(forecast_errors),
                budgetMae=mean(budget_errors),
                worstYear=revised[worst]["year"] if extra[worst] > 0 else None,
                worstExtraError=extra[worst] if extra[worst] > 0 else None)


def tax_offset(cases):
    gross = sum(c["grossError"] for c in cases)
    net = sum(abs(c["signedError"]) for c in cases)
    largest = max(cases, key=lambda c: c["grossError"] - abs(c["signedError"]))
    return dict(grossMae=gross/len(cases), netMae=net/len(cases),
                cancelledShare=(gross-net)/gross if gross else None,
                largestYear=largest["year"], largestAmount=largest["grossError"] - abs(largest["signedError"]),
                largestGross=largest["grossError"], largestNet=abs(largest["signedError"]),
                largestSignedErrors=largest["signedTaxes"])


def build(cases):
    if not cases:
        raise ValueError("Input has no forecast periods")
    scored = defaultdict(list)
    years = set()
    for c in cases.values():
        c["interval"] = estimate_interval(cases, c, "forecast")
        c["initialInterval"] = estimate_interval(cases, c, "budget")
        if c["actual"] is not None:
            scored[c["step"]].append(c)
            years.add(c["year"])
    if not years:
        raise ValueError("No settled fiscal years for evaluation")
    periods = []
    for step, records in sorted(scored.items()):
        monthly_band = interval_history(records, "interval")
        budget_band = interval_history(records, "initialInterval")
        monthly_band.update(budgetHits=budget_band["hits"], budgetMeanWidth=budget_band["meanWidth"])
        periods.append(dict(step=step, n=len(records), alerts=classify_history(records, THRESHOLD),
                            sensitivity=[dict(threshold=t, **classify_history(records, t)) for t in SENSITIVITY],
                            interval=monthly_band, revised=revised_history(records),
                            offset=tax_offset(records)))
    last = cases[max(cases)]
    latest = {k: last[k] for k in ("year", "step", "releaseDate", "budget", "forecast", "interval", "initialInterval")}
    latest["forecastClass"] = classify(last["forecastGap"])
    return dict(version=1, unit="million JPY", threshold=THRESHOLD, classes=CLASSES,
                calibration=dict(count=HISTORY, target=float(TARGET), rank=RANK, newestLag=LAG),
                firstYear=min(years), lastYear=max(years), latest=latest, periods=periods)


def export_cases(path, cases):
    fields = ("year step month release_date release_date_evidence initial_budget published_budget forecast "
              "outturn forecast_gap outturn_gap forecast_class outturn_class forecast_error "
              "income_error corporate_error consumption_error other_error gross_error net_absolute_error "
              "offset_amount calibration_first_fy calibration_last_fy band_low band_high band_covered "
              "budget_band_low budget_band_high budget_band_covered monthly_source outturn_source").split()
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(fields)
        for c in cases.values():
            iv = c["interval"]
            actual = c["actual"]
            abs_error = None if actual is None else abs(c["signedError"])
            kept = (None if actual is None or iv is None
                    else int(iv["low"] <= actual <= iv["high"]))
            bv = c["initialInterval"]
            budget_bounds = ([None, None, None] if bv is None else
                             [bv["low"], bv["high"], None if actual is None else int(bv["low"] <= actual <= bv["high"])])
            bounds = ([None] * 4 if iv is None else
                      [iv["firstCalibrationYear"], iv["lastCalibrationYear"], iv["low"], iv["high"]])
            writer.writerow([c["year"], c["step"], c["month"], c["releaseDate"], DATE_EVIDENCE[c["dateEvidence"]],
                             c["budget"], c["publishedBudget"], c["forecast"], actual, c["forecastGap"],
                             c["actualGap"], classify(c["forecastGap"]),
                             None if actual is None else classify(c["actualGap"]),
                             c["signedError"], *c["signedTaxes"].values(), c["grossError"], abs_error,
                             None if actual is None else c["grossError"] - abs_error,
                             *bounds, kept, *budget_bounds, c["source"], c["outturnSource"]])


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("input_csv", type=Path, nargs="?", default=HERE / "observations.csv")
    args.add_argument("output_directory", type=Path, nargs="?", default=HERE)
    options = args.parse_args()
    cases = read_cases(options.input_csv)
    payload = build(cases)
    options.output_directory.mkdir(parents=True, exist_ok=True)
    (options.output_directory / "decision.json").write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n", encoding="utf-8")
    export_cases(options.output_directory / "decision-cases.csv", cases)


if __name__ == "__main__":
    main()

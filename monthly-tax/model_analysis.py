"""Compare monthly tax nowcasts by fiscal year. Use Python 3.8+ and the published observations.csv.

From the monthly-tax directory, run:
    python3 model_analysis.py
Or pass the input CSV and output JSON as positional arguments. Amounts are millions of yen.
"""
import argparse
import csv
import json
from collections import Counter, defaultdict
from dataclasses import dataclass
from pathlib import Path
from statistics import mean, median
from typing import Optional

HERE = Path(__file__).resolve().parent
LABELS = {"全体": "total", "所得税": "income", "法人税": "corporate",
          "消費税": "consumption", "その他": "other"}
PARTS = ("income", "corporate", "consumption", "other")
# In a tie, prefer the published budget, then the previous-year remainder, then the blend.
CANDIDATES = ("published", "seasonal", "blend")
METHODS = ("initial", "published", "seasonal", "blend", "selected", "adjusted")
TRAINING = 5


@dataclass(frozen=True)
class Entry:
    initial: int
    published: int
    seasonal: int
    actual: Optional[int]
    period: str
    release: str
    source: str
    actual_source: str

    def candidates(self):
        # Half a million yen is exactly representable. Keep the half unit through scoring.
        return {"published": self.published, "seasonal": self.seasonal,
                "blend": (self.published + self.seasonal) / 2}


def read_table(filename):
    records = defaultdict(dict)
    with filename.open(encoding="utf-8-sig", newline="") as stream:
        for line in csv.DictReader(stream):
            key = (int(line["年度"]), int(line["期"]))
            group = records[key]
            tax = LABELS[line["税目"]]
            if tax in group:
                raise ValueError(f"Duplicate observation for {key} {tax}")
            actual = int(line["決算"]) if line["決算"] else None
            group[tax] = Entry(int(line["当初予算"]), int(line["月報掲載予算"]),
                               int(line["着地試算"]), actual, line["対象年月"],
                               line["公表日"], line["月報PDF"], line["決算PDF"])
    if not records:
        raise ValueError("No observations found.")
    for key, group in records.items():
        if set(group) != set(LABELS.values()):
            raise ValueError(f"Incomplete tax breakdown at {key}")
        for field in ("initial", "published", "seasonal", "actual"):
            total = getattr(group["total"], field)
            parts = [getattr(group[tax], field) for tax in PARTS]
            if total is None:
                if any(p is not None for p in parts):
                    raise ValueError(f"Partial outturn at {key}")
            elif any(p is None for p in parts) or sum(parts) != total:
                raise ValueError(f"Components do not reconcile for {key}, {field}")
    return records


def choose_method(training, tax):
    losses = {method: 0 for method in CANDIDATES}
    for group in training:
        entry = group[tax]
        for method, prediction in entry.candidates().items():
            losses[method] += abs(prediction - entry.actual)
    return min(CANDIDATES, key=losses.get)


def forecast(records, year, step):
    # Same reporting period only. Always skip FY Y-1, even when its outturn appears in a late release.
    training = [records.get((y, step)) for y in range(year - TRAINING - 1, year - 1)]
    if any(group is None or group["total"].actual is None for group in training):
        return None
    current = records[(year, step)]
    parts = []
    previous = records.get((year, step - 1))
    for tax in PARTS:
        entry = current[tax]
        choice = choose_method(training, tax)
        values = entry.candidates()
        change = entry.seasonal - previous[tax].seasonal if previous else None
        parts.append(dict(key=tax, choice=choice, selected=values[choice], change=change, **values))
    total = current["total"]
    correction = median(group["total"].actual - group["total"].seasonal for group in training)
    estimates = dict(initial=total.initial, **total.candidates(),
                     selected=sum(part["selected"] for part in parts), adjusted=total.seasonal + correction)
    return dict(year=year, step=step, period=total.period, release=total.release, source=total.source,
                budget=total.initial, estimates=estimates, byTax=parts,
                trainingStart=year - TRAINING - 1, trainingEnd=year - 2)


def comparisons(errors, benchmark):
    differences = [error["selected"] - error[benchmark] for error in errors]
    return dict(wins=sum(value < 0 for value in differences),
                ties=differences.count(0), losses=sum(value > 0 for value in differences))


def single_year_sensitivity(records, years, step):
    """Compare baseline and seasonal MAE after omitting each single FY, without refitting."""
    output = {}
    for tax in ("total",) + PARTS:
        rows = [records[(y, step)][tax] for y in years]
        initial = [abs(row.initial - row.actual) for row in rows]
        seasonal = [abs(row.seasonal - row.actual) for row in rows]
        initial_sum, seasonal_sum = sum(initial), sum(seasonal)
        n = len(years)
        full_gain = (initial_sum - seasonal_sum) / n
        alternatives = []
        for year, initial_error, seasonal_error in zip(years, initial, seasonal):
            initial_mae = (initial_sum - initial_error) / (n - 1)
            seasonal_mae = (seasonal_sum - seasonal_error) / (n - 1)
            alternatives.append(dict(omittedYear=year, initial=initial_mae,
                                     seasonal=seasonal_mae, gain=initial_mae - seasonal_mae))
        least = min(alternatives, key=lambda row: row["gain"])
        most = max(alternatives, key=lambda row: row["gain"])
        output[tax] = dict(fullGain=full_gain, minGain=least["gain"], maxGain=most["gain"],
                           minOmittedYear=least["omittedYear"], maxOmittedYear=most["omittedYear"],
                           opposite=[a for a in alternatives if a["gain"] * full_gain < 0])
    return output


def summarize_step(records, years, step):
    losses = []
    shares = []
    common_years = []
    choice_counts = {tax: Counter() for tax in PARTS}
    changes = []
    gains = []
    cases = []
    for year in years:
        group = records[(year, step)]
        total = group["total"]
        error = total.seasonal - total.actual
        components = {tax: group[tax].seasonal - group[tax].actual for tax in PARTS}
        cases.append(dict(year=year, error=error, components=components,
                          source=total.source, actualSource=total.actual_source))
        previous = records.get((year, step - 1))
        if previous:
            before = previous["total"].seasonal
            changes.append(abs(total.seasonal - before))
            gains.append(abs(before - total.actual) - abs(error))
        current = forecast(records, year, step)
        if current is None:
            continue
        common_years.append(year)
        abs_errors = {method: abs(current["estimates"][method] - total.actual) for method in METHODS}
        losses.append(abs_errors)
        shares.append({method: 100 * value / total.initial for method, value in abs_errors.items()})
        for part in current["byTax"]:
            choice_counts[part["key"]][part["choice"]] += 1
    if not losses:
        raise ValueError(f"No scored rolling forecasts for step {step}")
    revision = None
    if changes:
        revision = dict(n=len(gains), closer=sum(gain > 0 for gain in gains),
                        farther=sum(gain < 0 for gain in gains), tied=gains.count(0),
                        meanAbsoluteRevision=mean(changes), meanErrorReduction=mean(gains))
    return dict(step=step, n=len(losses), firstYear=common_years[0], lastYear=common_years[-1],
                mae={m: mean(row[m] for row in losses) for m in METHODS},
                meanAbsolutePercentOfInitial={m: mean(row[m] for row in shares) for m in METHODS},
                selectedVsSeasonal=comparisons(losses, "seasonal"), selectedVsBlend=comparisons(losses, "blend"),
                choices={tax: {k: choice_counts[tax][k] for k in CANDIDATES} for tax in PARTS},
                revision=revision, historicalN=len(cases), sensitivity=single_year_sensitivity(records, years, step),
                worst=sorted(cases, key=lambda row: (-abs(row["error"]), row["year"]))[:3])


def build(filename):
    records = read_table(filename)
    latest_year, latest_step = max(records)
    closed = sorted({year for (year, step), group in records.items() if group["total"].actual is not None})
    months = []
    for step in sorted({s for _, s in records}):
        years = [y for y in closed if (y, step) in records and records[(y, step)]["total"].actual is not None]
        months.append(summarize_step(records, years, step))
    latest = forecast(records, latest_year, latest_step)
    if latest is None:
        raise ValueError("Insufficient training data for the latest estimate")
    return dict(firstYear=min(m["firstYear"] for m in months), lastYear=max(m["lastYear"] for m in months),
                trainingYears=TRAINING, months=months, latest=latest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("observations", type=Path, nargs="?", default=HERE / "observations.csv")
    parser.add_argument("output", type=Path, nargs="?", default=HERE / "model.json")
    args = parser.parse_args()
    data = build(args.observations)
    args.output.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"),
                                      allow_nan=False) + "\n", encoding="utf-8")

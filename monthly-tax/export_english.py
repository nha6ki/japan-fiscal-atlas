"""Export the same source-linked observations with English column names and categories."""
import csv
from pathlib import Path

HERE = Path(__file__).resolve().parent
FIELDS = {
    "年度":"fiscal_year", "期":"step", "対象年月":"month","区分":"phase", "公表日":"release_date",
    "公表日の根拠":"release_date_evidence","税目":"tax",
    "当初予算":"initial_budget","月報掲載予算":"budget_in_release","当年累計":"current_ytd",
    "前年同期累計":"prior_comparable_ytd","月報掲載前年通期":"prior_full_year_in_release",
    "着地試算":"forecast","当初予算差":"forecast_minus_initial","決算":"outturn","符号付き誤差":"forecast_minus_outturn",
    "月報PDF":"monthly_pdf","月報Excel":"monthly_workbook","当初予算説明PDF":"initial_budget_pdf",
    "決算PDF":"outturn_pdf","公表日出典":"release_date_source","初公表時の復元出典":"first_release_reconstruction_source",
}
VALUES = {
    "phase":{"年度内":"fiscal year","翌年度整理期間":"following April settlement period"},
    "tax":{"全体":"Total","所得税":"Income tax","法人税":"Corporation tax","消費税":"Consumption tax","その他":"Other"},
    "release_date_evidence":{"財務省掲載履歴":"MOF release history","未照合":"unverified",
                             "財務省履歴と不一致・同時期の外部報道":"contemporary reporting; differs from MOF history"}
}

def export():
    with (HERE / "observations.csv").open(encoding="utf-8-sig", newline="") as source, \
         (HERE / "observations-en.csv").open("w", encoding="utf-8-sig", newline="") as dest:
        rows = csv.DictReader(source)
        if set(rows.fieldnames) != set(FIELDS):
            raise ValueError("Source headers have changed")
        out = csv.DictWriter(dest, fieldnames=list(FIELDS.values()), lineterminator="\n")
        out.writeheader()
        for r in rows:
            row = {english: r[japanese] for japanese, english in FIELDS.items()}
            for column, mapping in VALUES.items():
                row[column] = mapping[row[column]]
            out.writerow(row)

if __name__ == "__main__":
    export()

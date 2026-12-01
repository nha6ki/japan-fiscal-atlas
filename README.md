# Japan Fiscal Atlas | 日本財政アトラス

[English edition](https://nha6ki.github.io/japan-fiscal-atlas/en/) · [日本語版](https://nha6ki.github.io/japan-fiscal-atlas/) · [Portfolio project](https://nha6ki.github.io/projects/japan-fiscal-atlas/)

This static site covers monthly general-account tax receipts, the risk of a miss against the initial tax budget, eight annual forecast studies and the medium-term fiscal outlook for revenue and interest. Both editions read the same analytical data. Sources and downloadable figures are linked from the individual studies.

Run `python3 -m http.server 8000` here. Open `http://localhost:8000/` for Japanese or `http://localhost:8000/en/` for English. The language link preserves the selected section or study. GitHub Pages serves the root of the main branch without a build step.

## Monthly tax analysis

The source-linked input is `monthly-tax/observations.csv`. Each row records a fiscal year, report month and tax group. Amounts are in millions of yen. Outturns and realised errors are used for scoring. Fiscal April and the following April settlement period are distinct. The English CSV preserves the amounts and sources and translates the column names and categories.

From the repository root, run:

```sh
python3 monthly-tax/analyze.py
python3 monthly-tax/decision_analysis.py
python3 monthly-tax/model_analysis.py
python3 monthly-tax/export_english.py
```

These scripts regenerate the monthly estimates, budget alerts, empirical ranges, tax-specific model comparisons, release-by-release scores and English observations. The site documents the tested periods, data cutoffs and small-sample limits for each analysis. The JRA study includes its own reproduction script in `jra-data/`.

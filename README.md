# Japan Fiscal Atlas | 日本財政アトラス

[English edition](https://nha6ki.github.io/japan-fiscal-atlas/en/) · [日本語版](https://nha6ki.github.io/japan-fiscal-atlas/) · [Portfolio project](https://nha6ki.github.io/projects/japan-fiscal-atlas/)

The atlas explains Japan’s central-government General Account using the Ministry of Finance’s settled revenue and expenditure accounts. The main analysis covers FY1996–FY2025. Both editions read the same [accounts data](accounts.json).

- **Overview** (`#home`): latest outturn, revenue and expenditure composition, and the largest changes from the preceding year.
- **Compare fiscal years** (`#compare`): compare any two available outturns or compare one year’s enacted initial budget with its outturn.
- **Explore a question** (`#explore`): in years when tax receipts increased, did General Account bond proceeds also rise? The contribution table reconciles each consecutive pair of years.
- **Fiscal risks** (`#risk`): 30 fiscal years of settled interest costs, daily 10-year yields aggregated by calendar month, year-end coupons and individual competitive auctions. Earlier interest figures use the published ¥0.1 trillion precision. The FY mean bid-to-cover gives equal weight to each auction.
- **Research archive** (`#archive`): previous datasets, monthly estimates, eight annual studies and medium-term projections retain their original URLs.

Budget and settlement amounts in the public JSON use hundreds of millions of yen. The separate interest series is explicitly denominated in trillions of yen, with a source and display precision for each observation. Government bond proceeds include tax-cut, reconstruction and pension special bonds where the General Account records these as bond revenue. The reported budget totals include any repayments to the deficit adjustment fund. Each year links to its budget and settlement sources. Other revenue and expenditure are residual categories. The closing balance is revenue less expenditure and includes amounts to be carried forward. The change in bond proceeds equals the change in spending plus the change in this balance, less the changes in tax receipts and other revenue. It describes the accounting relationship between the amounts. It does not estimate the causal effect of tax or borrowing policy.

Run `python3 -m http.server 8000` here. Open `http://localhost:8000/` for Japanese or `http://localhost:8000/en/` for English. The language link preserves the selected section or study. GitHub Pages serves the root of the main branch without a build step.

## Archived monthly tax analysis

The source-linked input is `monthly-tax/observations.csv`. Each row records a fiscal year, report month and tax group. Amounts are in millions of yen. Outturns and realised errors are used for scoring. Fiscal April and the following April settlement period are distinct. The English CSV preserves the amounts and sources and translates the column names and categories.

From the repository root, run:

```sh
python3 monthly-tax/analyze.py
python3 monthly-tax/decision_analysis.py
python3 monthly-tax/model_analysis.py
python3 monthly-tax/export_english.py
```

These scripts regenerate the monthly estimates, budget alerts, empirical ranges, tax-specific model comparisons, release-by-release scores and English observations. The site documents the tested periods, data cutoffs and small-sample limits for each analysis. The JRA study includes its own reproduction script in `jra-data/`.

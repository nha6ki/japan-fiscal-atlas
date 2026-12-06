async function showInterestRates(panel, series, {t, fy, money, table}) {
  const base = document.documentElement.lang === "en" ? "../" : "";
  const dataUrl = base + "jgb-rates.json?v=30y1";
  let data;
  try {
    const response = await fetch(dataUrl);
    if (!response.ok) throw Error("HTTP " + response.status);
    data = await response.json();
  } catch {
    if (!panel.isConnected) return;
    panel.innerHTML = `<p role="alert">${t("金利データを読み込めませんでした。","Interest-rate data could not be loaded.")} <button type="button">${t("再読み込み","Try again")}</button></p>`;
    panel.querySelector("button").onclick = () => showInterestRates(panel, series, {t, fy, money, table});
    return;
  }
  if (!panel.isConnected) return;
  const cover = m => m.bids100mYen / m.accepted100mYen;
  const auctionsIn = month => month.auctions ?? [month];
  const pct = n => n.toFixed(2) + "%";
  const times = n => n.toFixed(2) + t("倍", "×");
  const periods = data.years.map(year => {
    const days = year.months.reduce((sum, m) => sum + m.days, 0);
    const yieldSum = year.months.reduce((sum, m) => sum + m.yieldSumPct, 0);
    const auctions = year.months.flatMap(auctionsIn);
    const meanCover = auctions.reduce((sum, auction) => sum + cover(auction), 0) / auctions.length;
    return {...year, market: yieldSum / days, meanCover};
  });
  const settled = new Map(series.map(row => [row.year, row.interestLabel]));
  const monthly = periods.flatMap(p => p.months);
  const rates = monthly.map(m => m.yieldSumPct / m.days);
  const values = [...rates, ...periods.map(p => p.couponPct)];
  const top = Math.ceil(Math.max(...values) * 2) / 2;
  const bottom = Math.floor(Math.min(...values) * 2) / 2;
  const x = i => 5 + 990 * i / (monthly.length - 1);
  const y = value => 5 + 140 * (top - value) / (top - bottom);
  const points = rates.map((rate, i) => x(i).toFixed(2) + "," + y(rate).toFixed(2)).join(" ");
  const yearEnds = new Map(periods.map(p => [p.months.at(-1).month, p.couponPct]));
  const marks = monthly.map((m, i) => yearEnds.has(m.month)
    ? `<line class="rate-dot" x1="${x(i)}" x2="${x(i)}" y1="${y(yearEnds.get(m.month))}" y2="${y(yearEnds.get(m.month)) + 0.01}" />` : "").join("");
  const annual = periods.map(p => [fy(p.fy), pct(p.market), pct(p.couponPct), settled.get(p.fy), times(p.meanCover)]);
  const graphTitle = t("10年国債の市場利回りと普通国債残高の平均利率","10-year market yield and average coupon on outstanding general bonds");
  panel.innerHTML = `<h2>${t("市場金利の上昇は、いつ国の利払いに表れたか","When did higher market yields reach the budget?")}</h2>
    <p>${t("10年国債の市場利回りは、2022年度平均の0.31％から2025年度には1.75％へ上がりました。同じ間に、発行済みの普通国債の平均利率は年度末で0.76％から0.98％へ、一般会計の利払費は7.15兆円から9.10兆円へ増えました。",
    "The 10-year market yield averaged 0.31% in FY2022 and 1.75% in FY2025. Over the same period, the year-end average coupon on outstanding general bonds rose from 0.76% to 0.98%, and General Account interest costs rose from ¥7.15 trillion to ¥9.10 trillion.")}</p>
    <figure class="rates-figure"><figcaption>${graphTitle}</figcaption>
    <div class="rates-key"><span>${t("市場利回り（月平均）","Market yield, monthly mean")}</span><span>${t("残高の平均利率（各3月末）","Average coupon, each March-end")}</span></div>
    <div class="rates-plot"><div class="rates-scale" aria-hidden="true"><span>${top.toFixed(1)}%</span><span style="top:${y(0)/1.5}%">0%</span><span>${bottom.toFixed(1)}%</span></div>
    <svg role="img" aria-label="${graphTitle}" viewBox="0 0 1000 150" preserveAspectRatio="none">
    <line class="rate-zero" x1="0" x2="1000" y1="${y(0)}" y2="${y(0)}"/><polyline class="rate-line" points="${points}" />${marks}</svg></div>
    <div class="rates-range"><span>${monthly[0].month}</span><span>${monthly[Math.floor(monthly.length / 2)].month}</span><span>${monthly.at(-1).month}</span></div></figure>
    <p>${t("1996年度の10年市場利回りは平均2.96％、発行済み普通国債の平均利率は年度末4.33％でした。市場利回りは2019年度の平均−0.10％から2022年度の0.31％へ上がった一方、この間も残高の平均利率は0.87％から0.76％へ下がりました。固定金利の既発債では、発行時に決めた利率が満期まで続きます。高い金利での新規発行や借り換えが重なるほど、平均利率も上がります。利払費には残高や支払時期も影響するため、この比較だけで金利上昇による増加額を切り分けることはできません。",
    "In FY1996, the 10-year market yield averaged 2.96% and outstanding general bonds carried a 4.33% average coupon at year-end. From FY2019 to FY2022, the market yield rose from −0.10% to 0.31% while the average coupon still fell from 0.87% to 0.76%. Existing fixed-rate bonds keep their coupons until maturity. New borrowing and refinancing gradually change the average coupon. Interest spending also depends on the amount outstanding and the timing of payments, so these observations cannot isolate the amount caused by higher rates.")}</p>
    <details class="rates-annual"><summary>${t("30年度の利回り・利払費・応札倍率を比較","Compare yields, interest costs and auction coverage over 30 fiscal years")}</summary>
    ${table(t("各年度は4月から翌年3月まで。利払費は兆円。1996〜2015年度は財務省公表の小数第1位までの決算額。","Fiscal years run from April to March. Interest costs are in trillions of yen. For FY1996–2015, the ministry published the series to one decimal place."),[t("年度","Fiscal year"),t("10年市場利回り（年度平均）","10-year yield (FY mean)"),t("残高の平均利率（年度末）","Average coupon (FY-end)"),t("一般会計の利払費","Interest costs"),t("応札倍率（年度平均）","Mean bid-to-cover")],annual,"rates-table")}
    <p>${t("市場利回りは財務省の残存10年の流通利回りで、月平均・年度平均とも公表日の単純平均です。残高の平均利率は普通国債の表面利率を残高で加重平均したものです（変動利付債は適用利率、無利子の割引国債は除外）。",
    "The market series is the Ministry of Finance’s constant-maturity 10-year yield. Monthly and fiscal-year means give equal weight to each published day. The year-end coupon is weighted by outstanding principal, uses the applicable rate on floating-rate bonds and excludes non-interest-bearing discount bonds.")}</p></details>
    <h3>${t("金利が上がった年、買い手の応札は減ったか","Did bids weaken as yields rose?")}</h3>
    <p>${t("通常の10年固定利付国債の競争入札では、平均応札倍率は2024年度の3.25倍から2025年度は3.28倍へ小幅に上昇しました。2025年度の各回は2.54〜3.92倍です。倍率は落札額に対して集まった応募額の大きさを示し、買い手の人数や、同じ金利で買う意思までは分かりません。",
    "Average bid-to-cover at regular 10-year fixed-rate auctions edged up from 3.25× in FY2024 to 3.28× in FY2025. Individual FY2025 auctions ranged from 2.54× to 3.92×. Coverage measures the amount bid relative to the amount accepted. It does not count buyers or show how much they would buy at an unchanged yield.")}</p>
    <details class="rates-monthly"><summary>${t("月別利回りと各回の入札結果を見る","Inspect monthly yields and individual auctions")}</summary>
    <div class="acct-controls"><label class="acct-select">${t("月別に見る年度","Fiscal year to inspect")}<select id="rates-year">${periods.slice().reverse().map(p => `<option value="${p.fy}">${fy(p.fy)}</option>`).join("")}</select></label></div>
    <div class="rates-months"></div><p>${t("各回の応札倍率は価格競争入札の応募額÷落札額。年度値は各回の倍率の単純平均です。月の入札回数は一定ではなく、入札のない月も市場利回りを掲載しています。非競争・非価格競争分、物価連動債、GX債、流動性供給入札は集計対象外です。",
    "Each ratio divides competitive bids by accepted competitive bids. The fiscal-year figure is the simple mean of auction ratios. A month may contain multiple auctions or none. Monthly yields are shown in either case. Non-competitive allocations, inflation-linked bonds, GX bonds and liquidity enhancement auctions are excluded.")}</p></details>
    <h3>${t("もし借り換え金利がさらに上がったら","What if refinancing rates rise further?")}</h3>
    <p>${t("財務省の2026年2月の条件付き試算では、2027年度以降の金利が試算1の前提より1ポイント高い場合、国債費は基準ケースより2027年度に0.8兆円、2028年度に2.1兆円、2029年度に3.8兆円増えます。各年度の差額で、対象は元本償還費なども含む国債費です。",
    "In the ministry’s February 2026 sensitivity analysis, rates one percentage point above Case 1 from FY2027 raise total debt service above baseline by ¥0.8 trillion in FY2027, ¥2.1 trillion in FY2028 and ¥3.8 trillion in FY2029. Each is a single-year difference. The measure includes principal redemption as well as interest.")} <a href="https://www.mof.go.jp/policy/budget/topics/outlook/sy2026a.htm">${t("財務省の試算と前提","MOF scenario and assumptions")}</a></p>
    <p class="policy-refs"><a href="${data.sources.market}">${t("市場利回り原表（CSV）","Daily yield source (CSV)")}</a><a href="${data.sources.coupons}">${t("平均利率原表（PDF）","Coupon source (PDF)")}</a><a href="${data.sources.auctions}">${t("入札原表（Excel）","Auction source (Excel)")}</a><a href="${dataUrl}" download="jgb-rates.json">${t("集計データ（JSON）","Download study data (JSON)")}</a></p>`;
  const selector = panel.querySelector("#rates-year");
  const amount = n => n.toLocaleString("en-US", {maximumFractionDigits: 2});
  function updateMonths() {
    const p = periods.find(year => year.fy === Number(selector.value));
    const rows = p.months.flatMap(month => {
      const yieldLabel = (month.yieldSumPct / month.days).toFixed(3) + "%";
      const auctions = auctionsIn(month);
      if (!auctions.length) return [[month.month + t("（入札なし）", " (no auction)"), yieldLabel, "—", "—", "—"]];
      return auctions.map(a => [a.auctionDate, yieldLabel, amount(a.bids100mYen), amount(a.accepted100mYen), times(cover(a))]);
    });
    panel.querySelector(".rates-months").innerHTML = table(t("利回りは入札日が属する月の平均。金額は億円。","Yield is the mean for the auction’s calendar month. Bid amounts are in ¥100 million."),
      [t("入札日","Auction date"),t("10年利回り（月平均）","10-year yield (month mean)"),t("応募額","Amount bid"),t("落札額","Amount accepted"),t("応札倍率","Bid-to-cover")],rows,"rates-table");
  }
  selector.addEventListener("change", updateMonths);
  updateMonths();
  if (new URLSearchParams(location.search).get("section") === "rates" && location.hash === "#risk" && window.scrollY < 5) {
    panel.scrollIntoView({block:"start"});
  }
}

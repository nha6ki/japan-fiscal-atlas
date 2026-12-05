function showFiscalRisk(host, years, {t, fy, money, table}) {
  // General Account transfers for interest, in thousands of yen (MOF settlements).
  const interestByYear = new Map([
    [2016, 8241265168], [2017, 7940383157], [2018, 7770497817], [2019, 7596069268],
    [2020, 7377057568], [2021, 7193825071], [2022, 7148919937], [2023, 7413894507],
    [2024, 7948868153], [2025, 9104799759]
  ]);
  const series = years.filter(row => interestByYear.has(row.year)).map(({year, actual}) => {
    const interest = interestByYear.get(year) / 100000;
    return {year, tax: actual.tax, bonds: actual.bonds, social: actual.social, interest, share: 100 * interest / actual.tax};
  });
  const latest = series.at(-1);
  const mof = "https://www.mof.go.jp/policy/budget/budger_workflow/account/";
  const editions = t("ja", "en");
  const imf = `https://www.imf.org/${editions}/publications/fandd/issues/2026/09/japans-debt-beyond-the-headlines-anand`;
  const consultation = "https://www.imf.org/en/news/articles/2026/04/02/pr-26105-japan-imf-executive-board-concludes-2026-article-iv-consult";
  const settlement = mof + "fy2025/ke0811.html";
  const link = (url, label) => `<a href="${url}">${label}</a>`;
  const cite = (url, ja, en) => link(url, t(ja,en));
  function interestSource(year) {
    if (year <= 2020) return "https://warp.ndl.go.jp/20250108/20250106210237/www.mof.go.jp/policy/budget/budger_workflow/account/fy2020/kessan_02_06.pdf#page=2";
    if (year === 2021) return mof + "fy2022/kessan_04_06.pdf#page=2";
    const files = {2022:"04_06", 2023:"05_06", 2024:"06_06", 2025:"07_05"};
    return mof + `fy${year}/kessan_${files[year]}.pdf#page=1`;
  }
  const rows = series.map(row => [fy(row.year), money(row.tax),
    link(interestSource(row.year), money(row.interest)), row.share.toFixed(2) + "%"]);
  const imfReading = cite(imf,"IMF専門家による解説（2026年9月）","IMF staff analysis (September 2026)");
  host.innerHTML = `<p class="acct-lead">${t("国債の元本や利息が期日に支払われないことを、ここでは「破綻（デフォルト）」と呼びます。今後数年で日本の支払い停止が有力と判断できる根拠は、今回調べた資料にはありません。一方、金利上昇でほかの政策に使える予算が狭まるリスクは、国が支払いを続けていても生じます。",
    "Here, default means missing a payment of government bond principal or interest when due. The sources reviewed give little basis for treating default in the next few years as a likely outcome. Higher interest costs can still put pressure on public services while every payment is made on time.")}</p>
    <div class="risk-horizons"><section><h2>${t("今後数年の返済を支える条件","What supports repayment in the near term?")}</h2>
      <p>${t("日本の国債のほとんどは円建てで、取引市場が大きく、政府債務の平均残存年限は約9年です。円安が円建て元本を直接膨らませることはなく、固定金利の既発債では金利上昇の影響も主に借り換え時に表れます。投資家の信認が大きく損なわれれば、新発債や借換債に高い利回りを求められ、期日に必要な資金の調達が難しくなります。",
      "Almost all Japanese government debt is denominated in yen. The bond market is deep, and average maturity is about nine years. A weaker yen does not directly raise the yen principal due. Existing fixed-rate bonds retain their coupons until maturity. A severe loss of investor confidence could raise refinancing rates and make it difficult to raise cash when payments come due.")}</p>${imfReading}</section>
      <section><h2>${t("中長期に財政を圧迫する条件","Where does pressure build over time?")}</h2>
      <p>${t("高い金利での借り換えが重なり、税収が利払いほど伸びなければ、同じ税収で賄える行政サービスは減ります。高齢化は医療・介護の支出も押し上げます。給付と負担をどう分け、災害や不況への備え、将来の成長につながる投資をどこまで維持するかが課題です。",
      "If debt is refinanced at higher rates and tax receipts grow more slowly than interest costs, less revenue is available for services. Population ageing also increases demand for health and long-term care. That leaves harder choices about benefits, who pays, and how much room to keep for emergencies and investment.")}</p>${cite(consultation,"IMFの対日審査（2026年4月・英語）","IMF Article IV consultation (April 2026)")}</section></div>
    <section class="acct-section"><h2>${t("決算で見る、税収に対する利払いの重さ","How much interest did the General Account bear relative to taxes?")}</h2>
      <div class="risk-observation"><div><span>${fy(latest.year)} · ${t("一般会計決算","General Account outturn")}</span><strong>${latest.share.toFixed(2)}%</strong></div>
      <p>${t(`税収${money(latest.tax)}兆円に対し、利払費は${money(latest.interest)}兆円でした。税収100円に対して、利払い約${latest.share.toFixed(1)}円に相当します。`,
      `Interest costs of ¥${money(latest.interest)} trillion compared with tax receipts of ¥${money(latest.tax)} trillion. That is about ¥${latest.share.toFixed(1)} of interest for every ¥100 of tax revenue.`)}</p></div>
      <figure class="risk-chart"><figcaption>${t("一般会計の利払費 ÷ 租税及印紙収入（％）","Interest costs as a percentage of tax and stamp revenue")}</figcaption>
      <ol>${series.map(row=>`<li><span>${fy(row.year)}</span><span class="risk-track" aria-hidden="true"><i style="width:${row.share / 20 * 100}%"></i></span><b>${row.share.toFixed(2)}%</b></li>`).join("")}</ol></figure>
      <p>${t("この割合は2016年度の14.86％から2022年度には10.05％に下がりました。その後は税収が増えたにもかかわらず、利払費がより速く増え、2025年度まで3年連続で上昇しました。",
      "The ratio fell from 14.86% in FY2016 to 10.05% in FY2022. It then rose in each of the next three years. Tax receipts grew throughout those three years, but interest costs grew faster.")}</p>
      <details><summary>${t("年度別の金額・計算方法・出典","Annual amounts, calculation and sources")}</summary>
      ${table(t("金額は兆円。利払費の金額から決算原表を開けます。","Amounts in trillions of yen. Each interest amount links to its source table."),[t("年度","Fiscal year"),t("租税及印紙収入","Tax and stamp revenue"),t("利払費","Interest costs"),t("利払費の税収比","Interest / tax revenue")],rows)}
      <p>${t("分子は国の一般会計から国債整理基金特別会計へ支出した公債利子等、年金特例公債利子、借入金利子、財務省証券利子の繰入額です。元本償還と事務取扱費を除きます。分母は同じ年度の租税及印紙収入（決算、億円単位）。割合は兆円表示に丸める前に計算しました。税収の用途を示す割合ではありません。",
      "The numerator sums General Account transfers for interest on government bonds, special pension bonds, loans and financing bills. It excludes principal repayments and administrative costs. The denominator is settled tax and stamp revenue for the same year, rounded to ¥100 million. Ratios use the figures before rounding to trillions. They measure relative size, not the earmarking of tax receipts.")}</p>
      ${cite("https://www.mof.go.jp/policy/budget/reference/statistics/04.xlsx","財務省「一般会計歳入決算額」税収原表（Excel）","MOF historical General Account receipts (Excel)")} · ${cite(settlement,"財務省「2025年度決算」","MOF FY2025 final accounts")}</details></section>
    <section class="acct-section rates-study" id="rates-study"><p role="status">${t("金利と入札の集計を読み込んでいます。","Loading rates and auctions…")}</p></section>
    <section class="acct-section"><h2>${t("増える支出をどの財源で賄うか","How will recurring spending be financed?")}</h2>
      <p>${t(`${fy(latest.year)}の一般会計では、税収${money(latest.tax)}兆円とともに、公債金${money(latest.bonds)}兆円を歳入に計上しました。歳出のうち社会保障関係費は${money(latest.social)}兆円でした。公債金は一般会計が借り入れて得た収入で、この数字からどの支出に何円充てたかは分かりません。`,
      `In ${fy(latest.year)}, the General Account recorded ¥${money(latest.tax)} trillion in tax receipts and ¥${money(latest.bonds)} trillion in bond proceeds. Social security expenditure was ¥${money(latest.social)} trillion. The accounts show how much revenue came from borrowing, without assigning that borrowing to individual services.`)} ${cite(settlement,"2025年度決算","FY2025 settlement")}</p>
      <p>${t("災害時の復旧は一時的でも、医療や介護の給付は翌年も続きます。保険料や税でどこまで賄うか、給付や自己負担をどう変えるかによって、家計の負担と将来の借入額は変わります。","Disaster repairs can be temporary. Health and long-term care benefits recur. Choices about taxes, insurance contributions, coverage and co-payments affect both household budgets and future borrowing needs.")}</p>
    </section>
    <section class="acct-section"><h2>${t("政府全体の債務はどう読むか","How to read the outlook for government debt")}</h2>
      <p>${t("IMFの2026年4月の対日審査では、2025年の一般政府の総債務はGDPの約207％と推計されています。国・地方・社会保障基金を含む一般政府の債務残高と、上の国の一般会計が1年間に支払った利子とでは、対象も期間も異なります。政府の金融資産は負担を評価する材料になりますが、年金資産など使途の決まった資産もあります。",
      "The IMF’s April 2026 review estimated 2025 gross general government debt at about 207% of GDP. This stock covers central government, local government and social security funds. The chart above measures one year’s interest transfers from the central General Account. Government financial assets also matter, although some, including pension assets, are reserved for specific purposes.")}</p>
      <p>${t("IMFの現行政策を前提とした見通しでは、債務のGDP比は当面低下し、利払いと高齢化関連の支出が重くなる2030年代半ばに再び上昇します。IMFの専門家は、高い金利で借り換えが進むと、政府の利払いが2025年から2031年にかけておおむね倍増すると見込んでいます。成長率、金利、税制や給付が変われば結果も変わります。これらの資料から、特定の年の破綻確率や、超えれば支払いが止まる債務比率は算出できません。",
      "Under the IMF’s current-policy baseline, debt falls relative to GDP for a time and turns upward again around the mid-2030s as interest and ageing-related spending rise. IMF staff project that refinancing at higher rates will roughly double government interest payments between 2025 and 2031. Growth, interest rates and changes to taxes or benefits can alter that outcome. These figures do not establish a probability of default in a particular year or a debt ratio that automatically triggers it.")}</p>
      <p class="policy-refs">${cite(consultation,"IMF対日審査の見通し","IMF baseline outlook")}${imfReading}</p></section>
    <p class="acct-section"><a href="#explore">${t("各年度の税収・公債金と補正予算を調べる","Explore annual tax receipts, borrowing and supplementary budgets")} →</a></p>`;
  showInterestRates(host.querySelector("#rates-study"), series, {t, fy, money, table});
}

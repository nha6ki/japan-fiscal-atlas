function showFiscalRisk(host, years, {t, fy, money, table}) {
  const mof = "https://www.mof.go.jp/policy/budget/budger_workflow/account/";
  const series = years.map(({year, actual, interest: published}) => {
    const interest = published.trillionYen * 10000;
    const share = 100 * interest / actual.tax;
    return {year, interest, share, tax: actual.tax, bonds: actual.bonds, social: actual.social,
      interestLabel: published.trillionYen.toFixed(published.decimalPlaces),
      shareLabel: share.toFixed(published.decimalPlaces) + "%", source: published.source};
  });
  const shareCeiling = Math.ceil(Math.max(...series.map(row => row.share)) / 5) * 5;
  const latest = series.at(-1);
  const editions = t("ja", "en");
  const imf = `https://www.imf.org/${editions}/publications/fandd/issues/2026/09/japans-debt-beyond-the-headlines-anand`;
  const consultation = "https://www.imf.org/en/news/articles/2026/04/02/pr-26105-japan-imf-executive-board-concludes-2026-article-iv-consult";
  const settlement = mof + "fy2025/ke0811.html";
  const link = (url, label) => `<a href="${url}">${label}</a>`;
  const cite = (url, ja, en) => link(url, t(ja,en));
  const rows = series.map(row => [fy(row.year), money(row.tax),
    link(row.source, row.interestLabel), row.shareLabel]);
  const imfReading = cite(imf,"IMF専門家による解説（2026年9月）","IMF staff analysis (September 2026)");
  host.innerHTML = `<p class="acct-lead">${t("国債の元本や利息が期日に支払われないことを、ここでは「破綻（デフォルト）」と呼びます。今後数年で日本の支払い停止が有力と判断できる根拠は、今回調べた資料にはありません。一方、金利上昇でほかの政策に使える予算が狭まるリスクは、国が支払いを続けていても生じます。",
    "Here, default means missing a payment of government bond principal or interest when due. The sources reviewed give little basis for treating default in the next few years as a likely outcome. Higher interest costs can still put pressure on public services while every payment is made on time.")}</p>
    <section class="acct-section" id="household-impact"><h2>${t("国の利払いが増えると、暮らしはどう変わる？","How could higher government interest costs affect households?")}</h2>
      <div class="risk-observation"><div><span>${fy(latest.year)} · ${t("一般会計決算","General Account outturn")}</span><strong>${latest.share.toFixed(2)}%</strong></div>
      <p>${t(`税収${money(latest.tax)}兆円に対し、利払費は${money(latest.interest)}兆円でした。税収100円に対して、利払い約${latest.share.toFixed(1)}円に相当します。`,
      `Interest costs of ¥${money(latest.interest)} trillion compared with tax receipts of ¥${money(latest.tax)} trillion. That is about ¥${latest.share.toFixed(1)} of interest for every ¥100 of tax revenue.`)}</p></div>
      <p>${t("この比率は国の予算の大きさを比べたものです。個人が納めた税金の使い道や、来年の税額を示すものではありません。家計への影響は、政府が財源をどう確保するかで変わります。","This ratio compares two amounts in the national accounts. It does not track an individual’s tax payments or determine next year’s tax bill. The effect on households depends on how the government finances its commitments.")} ${cite(settlement,"財務省・一般会計決算","Ministry of Finance final accounts (Japanese)")}</p>
      <h3>${t("公共サービスと手取りには、予算の選択が響く","Budget choices affect public services and take-home pay")}</h3>
      <p>${t("利払いが増え、税収などの収入も借入額も同じなら、ほかの支出に使える額は減ります。たとえば学校の改修を先送りすれば、利用する子どもに影響します。事業を維持して増税で賄えば、どの税を変えるかで負担する世帯が変わります。追加の国債で賄えば当面のサービスは維持できますが、その国債にも今後の利払いが生じます。どれを選んだかは、各年度の予算で確かめられます。","If interest costs rise while revenue and borrowing stay the same, less is available for other spending. Delaying school repairs would affect the children using those buildings. Keeping the work on schedule and raising taxes would affect different households depending on the tax chosen. Additional borrowing could keep services running today while adding future interest costs. Each year’s budget records the choices actually made.")} ${cite("https://www.mof.go.jp/tax_information/qanda024.html","財務省・国債費と政策経費","Ministry of Finance on debt service and public spending (Japanese)")}</p>
      <h3>${t("実際に変わった負担：病院の窓口で払う額","A change patients experienced at the clinic")}</h3>
      <p>${t("2022年10月、後期高齢者医療制度では、一定の所得がある人の窓口負担が1割から2割になりました。保険適用の医療費が1万円なら、上限や軽減措置を適用する前の負担額は1,000円から2,000円になります。政府が理由に挙げたのは、現役世代の保険料負担の伸びを抑えることです。利払いの増加で医療費が自動的に上がった事例ではありません。","In October 2022, some patients in Japan’s older-person health insurance system moved from a 10% to a 20% copayment based on income. For ¥10,000 of covered care, that means ¥2,000 instead of ¥1,000 before caps or relief. The government’s stated aim was to slow the rise in working-age people’s insurance contributions. The change came through a decision about who pays for care.")} ${cite("https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iryouhoken/newpage_21060.html","厚生労働省・窓口負担の見直し","Health ministry copayment rules (Japanese)")} · ${cite("https://www.mhlw.go.jp/content/000720027.pdf","改正の理由（閣議決定）","Cabinet rationale (Japanese PDF)")}</p>
      <h3>${t("住宅ローンと預金には、契約金利が響く","Mortgage and deposit rates affect households directly")}</h3>
      <p>${t("変動金利の住宅ローンは、契約の見直し時に適用金利が上がると、支払う利息が増えます。毎月の返済額に反映される時期は契約次第です。全期間固定なら、契約済みの金利は満期まで変わりません。預金が多い世帯では、預金金利が上がると受取利息が増えます。国の利払費を見ても、自分のローン金利や預金金利がいくら変わるかは分かりません。","When a variable mortgage resets at a higher rate, the borrower owes more interest. The contract determines when monthly payments change. A mortgage fixed for its full term keeps its agreed rate. Savers can earn more when their deposit rate rises. The government’s interest bill alone cannot tell a household how its bank will reprice a loan or deposit.")} ${cite(t("https://www.boj.or.jp/research/brp/fsr/fsr261023.htm","https://www.boj.or.jp/en/research/brp/fsr/fsr261023.htm"),"日本銀行・金融システムレポート","Bank of Japan Financial System Report")}</p>
    </section>
    <div class="risk-horizons"><section><h2>${t("今後数年の返済を支える条件","What supports repayment in the near term?")}</h2>
      <p>${t("日本の国債のほとんどは円建てで、取引市場が大きく、政府債務の平均残存年限は約9年です。円安が円建て元本を直接膨らませることはなく、固定金利の既発債では金利上昇の影響も主に借り換え時に表れます。投資家の信認が大きく損なわれれば、新発債や借換債に高い利回りを求められ、期日に必要な資金の調達が難しくなります。",
      "Almost all Japanese government debt is denominated in yen. The bond market is deep, and average maturity is about nine years. A weaker yen does not directly raise the yen principal due. Existing fixed-rate bonds retain their coupons until maturity. A severe loss of investor confidence could raise refinancing rates and make it difficult to raise cash when payments come due.")}</p>${imfReading}</section>
      <section><h2>${t("中長期に財政を圧迫する条件","Where does pressure build over time?")}</h2>
      <p>${t("高い金利での借り換えが重なり、税収が利払いほど伸びなければ、同じ税収で賄える行政サービスは減ります。高齢化は医療・介護の支出も押し上げます。給付と負担をどう分け、災害や不況への備え、将来の成長につながる投資をどこまで維持するかが課題です。",
      "If debt is refinanced at higher rates and tax receipts grow more slowly than interest costs, less revenue is available for services. Population ageing also increases demand for health and long-term care. That leaves harder choices about benefits, who pays, and how much room to keep for emergencies and investment.")}</p>${cite(consultation,"IMFの対日審査（2026年4月・英語）","IMF Article IV consultation (April 2026)")}</section></div>
    <section class="acct-section"><h2>${t("決算で見る、税収に対する利払いの重さ","How much interest did the General Account bear relative to taxes?")}</h2>

      <figure class="risk-chart"><figcaption>${t("一般会計の利払費 ÷ 租税及印紙収入（％）","Interest costs as a percentage of tax and stamp revenue")}</figcaption>
      <ol>${series.map(row=>`<li><span>${fy(row.year)}</span><span class="risk-track" aria-hidden="true"><i style="width:${row.share / shareCeiling * 100}%"></i></span><b>${row.shareLabel}</b></li>`).join("")}</ol></figure>
      <p>${t("1996年度の利払費は10.7兆円で、税収の約20.6％に相当しました。この割合は2016年度の14.86％から2022年度には10.05％に下がりました。その後は税収が増えたにもかかわらず、利払費がより速く増え、2025年度まで3年連続で上昇しました。",
      "In FY1996, interest spending was ¥10.7 trillion, equivalent to about 20.6% of tax revenue. The ratio fell from 14.86% in FY2016 to 10.05% in FY2022. It then rose in each of the next three years. Tax receipts grew throughout those three years, but interest costs grew faster.")}</p>
      <details><summary>${t("年度別の金額・計算方法・出典","Annual amounts, calculation and sources")}</summary>
      ${table(t("金額は兆円。利払費の金額から決算原表を開けます。","Amounts in trillions of yen. Each interest amount links to its source table."),[t("年度","Fiscal year"),t("租税及印紙収入","Tax and stamp revenue"),t("利払費","Interest costs"),t("利払費の税収比","Interest / tax revenue")],rows)}
      <p>${t("分子は国の一般会計から国債整理基金特別会計へ支出した公債利子等、年金特例公債利子、借入金利子、財務省証券利子の繰入額です。元本償還と事務取扱費を除きます。分母は同じ年度の租税及印紙収入（決算、億円単位）。1996〜2015年度は財務省が0.1兆円単位で公表した決算額を用い、税収比は小数第1位まで示します。2016年度以降は決算明細の千円単位の額から計算しています。税収の用途を示す割合ではありません。",
      "The numerator sums General Account transfers for interest on government bonds, special pension bonds, loans and financing bills. It excludes principal repayments and administrative costs. The denominator is settled tax and stamp revenue for the same year, rounded to ¥100 million. For FY1996–2015 the source reports outturns to ¥0.1 trillion and the ratios are shown to one decimal place. From FY2016 ratios use settlement detail in thousands of yen. They measure relative size, not the earmarking of tax receipts.")}</p>
      ${cite("https://www.mof.go.jp/policy/budget/reference/statistics/04.xlsx","財務省「一般会計歳入決算額」税収原表（Excel）","MOF historical General Account receipts (Excel)")} · ${cite(settlement,"財務省「2025年度決算」","MOF FY2025 final accounts")}</details></section>
    <section class="acct-section rates-study" id="rates-study"><p role="status">${t("金利と入札の集計を読み込んでいます。","Loading rates and auctions…")}</p></section>
    <section class="acct-section"><h2>${t("増える支出をどの財源で賄うか","How will recurring spending be financed?")}</h2>
      <p>${t(`${fy(latest.year)}の一般会計では、税収${money(latest.tax)}兆円とともに、公債金${money(latest.bonds)}兆円を歳入に計上しました。歳出のうち社会保障関係費は${money(latest.social)}兆円でした。公債金は一般会計が借り入れて得た収入で、この数字からどの支出に何円充てたかは分かりません。`,
      `In ${fy(latest.year)}, the General Account recorded ¥${money(latest.tax)} trillion in tax receipts and ¥${money(latest.bonds)} trillion in bond proceeds. Social security expenditure was ¥${money(latest.social)} trillion. The accounts show how much revenue came from borrowing, without assigning that borrowing to individual services.`)} ${cite(settlement,"2025年度決算","FY2025 settlement")}</p>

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

const atlasEnglish = document.documentElement.lang === "en";
const atlasTitle = atlasEnglish ? "Japan Fiscal Atlas" : "日本財政アトラス";
const atlasStudies = atlasEnglish ? {
  "#corporate": showCorporateEN, "#jra": showJraEN, "#pension": showPensionEN, "#allocation": showAllocationEN,
  "#filp": showFilpEN, "#debt": showDebtEN, "#fx": showFxEN, "#patent": showPatentEN
} : {
  "#corporate": showCorporate, "#jra": showJra, "#pension": showPension, "#allocation": showAllocation,
  "#filp": showFilp, "#debt": showDebt, "#fx": showFx, "#patent": showPatent
};
const atlasPages = {
  home: atlasEnglish ? showHomeEN : showHome,
  annual: atlasEnglish ? showAnnualEN : showAnnual,
  outlook: atlasEnglish ? showOutlookEN : showOutlook,
  "monthly-tax": atlasEnglish ? showMonthlyTaxEN : showMonthlyTax,
  "tax-decisions": showTaxDecisions
};
const overflowObserver = new ResizeObserver(entries => {
  for (const {target} of entries) {
    const overflow = target.scrollWidth > target.clientWidth + 1 && target.clientWidth > 0;
    target.previousElementSibling.hidden = !overflow;
    target.tabIndex = overflow ? 0 : -1;
  }
});

function addStudyNavigation() {
  const panels = Array.from(app.querySelectorAll(':scope > .panel'));
  if (!panels.length) return;
  const nav = document.createElement('nav');
  nav.className = 'section-nav';
  nav.setAttribute('aria-label', (atlasEnglish ? 'On this page' : 'ページ内目次'));
  const label = document.createElement('label');
  label.textContent = (atlasEnglish ? 'On this page' : 'ページ内目次');
  const select = document.createElement('select');
  select.add(new Option((atlasEnglish ? 'Select a section' : 'セクションを選ぶ'), ''));
  panels.forEach((panel, index) => {
    const heading = panel.querySelector('h2');
    if (heading) select.add(new Option(heading.textContent, String(index)));
  });
  select.onchange = () => {
    if (select.value === '') return;
    const heading = panels[Number(select.value)].querySelector('h2');
    heading.tabIndex = -1;
    heading.focus({preventScroll: true});
    heading.scrollIntoView({block: 'start'});
    select.value = '';
  };
  label.append(select);
  nav.append(label);
  panels[0].before(nav);
  app.querySelectorAll('.fiscal-scroll, .jra-scroll').forEach(region => {
    const hint = document.createElement('p');
    hint.className = 'scroll-hint';
    hint.textContent = region.querySelector('svg') ? (atlasEnglish ? 'Scroll horizontally to see every fiscal year' : '横にスクロールして全年度を表示') : (atlasEnglish ? 'Scroll horizontally to see all columns' : '横にスクロールして全列を表示');
    hint.hidden = true;
    region.before(hint);
    region.setAttribute('role','region');
    if (!region.hasAttribute('aria-label')) region.setAttribute('aria-label', region.querySelector('svg') ? (atlasEnglish ? 'Chart by fiscal year' : '年度別グラフ') : (atlasEnglish ? 'Data table' : 'データ表'));
    overflowObserver.observe(region);
  });
  const back = document.createElement('a');
  back.className = 'back-to-results';
  back.href = '#domains';
  back.textContent = (atlasEnglish ? 'Back to annual forecasts' : '予測結果一覧に戻る');
  app.append(back);
}

async function navigate(event) {
  overflowObserver.disconnect();
  const route = location.hash;
  const study = atlasStudies[route];
  const page = ["#domains", "#annual", "#topics"].includes(route) ? "annual"
    : Object.hasOwn(atlasPages, route.slice(1)) ? route.slice(1) : "home";
  const languageLink = document.querySelector(".atlas-language");
  languageLink.href = (atlasEnglish ? "../" : "en/") + (route || "#home");
  document.body.dataset.view = study ? "study" : page;
  if (study) {
    await study();
    if (location.hash !== route) return;
    addStudyNavigation();
  } else {
    atlasPages[page]();
  }
  const heading = app.querySelector("h1");
  document.title = (page === "home" && !study) || !heading ? atlasTitle
    : heading.textContent + (atlasEnglish ? " | " : "｜") + atlasTitle;
  if (event && !study && heading) {
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
  }
  window.scrollTo(0,0);
}
window.addEventListener("hashchange", navigate);
navigate();

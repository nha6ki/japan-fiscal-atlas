const atlasEnglish = document.documentElement.lang === "en";
const atlasTitle = atlasEnglish ? "Japan Fiscal Atlas" : "日本財政アトラス";
const legacyPages=["annual","topics","domains","corporate","jra","pension","allocation","filp","debt","fx","patent","outlook","monthly-tax","tax-decisions"];
let navigationCount=0, legacyPromise;
const loadedFiles=new Set();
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

function showArchive() {
 const entries=atlasEnglish ? [["#domains","Annual forecasts by subject","Compare forecasts with budgets and plans across eight indicators."],["#monthly-tax","Monthly tax forecasts","Track estimates of full-year general-account tax and stamp revenue."],["#tax-decisions","Tax revenue and budget risk","Explore how often monthly data signalled a material budget miss."],["#outlook","Medium-term fiscal outlook","Compare tax revenue and interest projections one to three years ahead."]]:
 [["#domains","分野別の年度予測","8分野の当初予算・計画と統計的な補正を比較。"],["#monthly-tax","月次税収と年度の着地","毎月の収納実績から一般会計税収の着地を試算。"],["#tax-decisions","税収の上振れ・下振れリスク","過去の決算で予算差の判定と試算範囲を検証。"],["#outlook","財政の中期見通し","税収・利払費の1〜3年度先の試算を比較。"]];
 app.innerHTML=`<h1>${atlasEnglish?"Research archive":"研究アーカイブ"}</h1><p>${atlasEnglish?"These studies use the dates, vintages and forecast periods given in each analysis. The main atlas reports the General Account’s final results.":"従来の予測研究を、公表当時の対象年度・資料とともに掲載しています。一般会計の確定した金額は「財政の全体像」で確認できます。"}</p><div class="atlas-entry-grid">${entries.map(([url,name,description])=>`<a href="${url}"><strong>${name}</strong><span>${description}</span></a>`).join("")}</div>`;
}

function loadLegacy() {
 if (legacyPromise) return legacyPromise;
 const common = atlasEnglish
   ? ["../budget-day.js","../jra-results.js","../domains.js","../outlook.js","studies-a.js","studies-b.js","monthly-en.js","home.js","../tax-decisions.js"]
   : ["budget-day.js","corporate.js","jra-results.js","jra.js","pension.js","allocation.js","filp.js","debt.js","fx.js","patent.js","domains.js","home.js","outlook.js","monthly-tax.js","tax-decisions.js"];
 legacyPromise=common.reduce((previous,path)=>previous.then(()=>new Promise((resolve,reject)=>{
   if (loadedFiles.has(path)) {resolve();return;}
   const script=document.createElement("script");
   script.src=path;
   script.onload=()=>{loadedFiles.add(path);resolve();};
   script.onerror=()=>{script.remove();reject(Error(path));};
   document.head.append(script);
 })),Promise.resolve()).catch(error=>{legacyPromise=undefined;throw error;});
 return legacyPromise;
}

function legacyRenderers() {
 return atlasEnglish ? {corporate:showCorporateEN,jra:showJraEN,pension:showPensionEN,allocation:showAllocationEN,filp:showFilpEN,debt:showDebtEN,fx:showFxEN,patent:showPatentEN,domains:showAnnualEN,outlook:showOutlookEN,"monthly-tax":showMonthlyTaxEN,"tax-decisions":showTaxDecisions}
 : {corporate:showCorporate,jra:showJra,pension:showPension,allocation:showAllocation,filp:showFilp,debt:showDebt,fx:showFx,patent:showPatent,domains:showAnnual,outlook:showOutlook,"monthly-tax":showMonthlyTax,"tax-decisions":showTaxDecisions};
}

function updateLanguageLink() {
  const edition = atlasEnglish ? "../" : "en/";
  document.querySelector(".atlas-language").href = edition + location.search + (location.hash || "#home");
}

// Save the chosen controls in the URL so a comparison can be shared or opened in the other edition.
app.addEventListener("change", event => {
  const control = event.target.closest(".acct-controls select");
  if (!control) return;
  const url = new URL(location.href);
  url.searchParams.set(control.name, control.value);
  history.replaceState(history.state, "", url);
  updateLanguageLink();
});

document.querySelector(".skip-link").addEventListener("click", event => {
  event.preventDefault();
  app.focus();
  app.scrollIntoView();
});

async function navigate(event) {
 const token=++navigationCount;
 overflowObserver.disconnect();
 const hash=location.hash;
 const raw=hash.slice(1);
 const old=legacyPages.includes(raw);
 const route=["annual","topics"].includes(raw)?"domains":old||["compare","explore","risk","archive"].includes(raw)?raw:"home";
 document.body.dataset.view=old?(route==="domains"?"annual":["outlook","monthly-tax","tax-decisions"].includes(route)?route:"study"):route==="archive"?"archive":"accounts";
 updateLanguageLink();
 const archiveLink = document.querySelector(".archive-link");
 if (old || route === "archive") archiveLink.setAttribute("aria-current", old ? "location" : "page");
 else archiveLink.removeAttribute("aria-current");
 document.querySelectorAll(".accounts-nav a").forEach(a=>{if(a.hash==="#"+route)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
 const archiveNotice=document.querySelector(".archived-notice");
 if(archiveNotice)archiveNotice.remove();
 if(old) {
   const notice=document.createElement("div");notice.className="archived-notice";
   notice.innerHTML=`<a href="#archive">${atlasEnglish?"Research archive":"研究アーカイブ"}</a> · ${atlasEnglish?"Historical forecast study":"公開時点の予測研究"}`;
   if (document.body.dataset.view === "study") {
     notice.innerHTML = `<a href="#archive">${atlasEnglish ? "Research archive" : "研究アーカイブ"}</a><span aria-hidden="true"> / </span><a href="#domains">${atlasEnglish ? "Annual forecasts" : "分野別の年度予測"}</a>`;
   }
   app.before(notice);
   app.innerHTML=`<p role="status">${atlasEnglish?"Loading study…":"研究資料を読み込んでいます。"}</p>`;
   try {
     await loadLegacy();
     if(token!==navigationCount)return;
     await legacyRenderers()[route]();
     if(token!==navigationCount)return;
     if(document.body.dataset.view==="study")addStudyNavigation();
   } catch {
     if(token!==navigationCount)return;
     app.innerHTML=`<h1>${atlasEnglish?"Research archive":"研究アーカイブ"}</h1><button type="button">${atlasEnglish?"Reload study":"再読み込み"}</button>`;
     app.querySelector("button").onclick=()=>navigate();
   }
 } else if(route==="archive")showArchive();else await showAccounts(route);
 if(token!==navigationCount)return;
 const heading=app.querySelector("h1");
 document.title=heading?heading.textContent+(atlasEnglish?" | ":"｜")+atlasTitle:atlasTitle;
 if(event&&heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
 window.scrollTo(0,0);
}
window.addEventListener("hashchange",navigate);
navigate();

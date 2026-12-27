'use strict';

(() => {
  const {
    LAW_META,
    LAS_TIERS,
    todayISO,
    isLawReviewDue,
    parseISODate,
    formatISODate,
    toUTCMs,
    addMonthsUTC,
    latestNoticeDateForMonthEnd,
    formatSekFromOre,
    calculateSchedule,
    buildSwedishNoticeText
  } = window.SeUppsagningCalc;

  const STORAGE_KEY = 'se-uppsagning.state.v1';
  const LANG_KEY = 'se-uppsagning.language';
  const el = id => document.getElementById(id);

  const language = el('language');
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const toastText = el('toastText');
  const toastUndo = el('toastUndo');

  let toastTimer = 0;
  let undoHandler = null;
  let previousSnapshot = null;

  function showToast(message, undoFn = null, durationMs = 2600) {
    if (!toast || !toastText) return;
    clearTimeout(toastTimer);
    undoHandler = typeof undoFn === 'function' ? undoFn : null;
    toastText.textContent = String(message ?? '');
    if (toastUndo) toastUndo.hidden = !undoHandler;
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      undoHandler = null;
      if (toastUndo) toastUndo.hidden = true;
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, undoHandler ? 4200 : durationMs);
  }

  if (toastUndo) {
    toastUndo.onclick = () => {
      const fn = undoHandler;
      clearTimeout(toastTimer);
      undoHandler = null;
      toastUndo.hidden = true;
      toast.classList.remove('show');
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
      if (fn) fn();
    };
  }

  function defaultState() {
    const today = todayISO();
    const parsedToday = parseISODate(today);
    const fourHalfYearsAgo = parsedToday
      ? formatISODate(addMonthsUTC(parsedToday, -54))
      : '2021-06-15';
    return {
      initiator: 'employer',
      empStart: fourHalfYearsAgo,
      empNoticeDate: today,
      agreedMonths: 0,
      lasMonthEnd: false,
      leaseNoticeDate: today,
      leaseType: 'hyresratt',
      monthlyRentSek: '12500',
      tenantName: '',
      landlordName: '',
      aptAddress: '',
      activeTab: 'las'
    };
  }

  function sampleState() {
    return {
      initiator: 'employer',
      empStart: '2021-03-01',
      empNoticeDate: '2026-03-16',
      agreedMonths: 0,
      lasMonthEnd: false,
      leaseNoticeDate: '2026-03-20',
      leaseType: 'hyresratt',
      monthlyRentSek: '14500',
      tenantName: 'Erik Lindqvist',
      landlordName: 'Stockholmshem AB',
      aptAddress: 'Ringvägen 104, lgh 1202, 118 60 Stockholm',
      activeTab: state.activeTab
    };
  }

  function loadState() {
    const base = defaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      return {
        ...base,
        initiator: parsed.initiator === 'employee' ? 'employee' : 'employer',
        empStart: typeof parsed.empStart === 'string' ? parsed.empStart : base.empStart,
        empNoticeDate: typeof parsed.empNoticeDate === 'string' ? parsed.empNoticeDate : base.empNoticeDate,
        agreedMonths: Number.isInteger(parsed.agreedMonths) ? parsed.agreedMonths : 0,
        lasMonthEnd: Boolean(parsed.lasMonthEnd),
        leaseNoticeDate: typeof parsed.leaseNoticeDate === 'string' ? parsed.leaseNoticeDate : base.leaseNoticeDate,
        leaseType: parsed.leaseType === 'privatuthyrning' ? 'privatuthyrning' : 'hyresratt',
        monthlyRentSek: typeof parsed.monthlyRentSek === 'string' ? parsed.monthlyRentSek : base.monthlyRentSek,
        tenantName: typeof parsed.tenantName === 'string' ? parsed.tenantName : '',
        landlordName: typeof parsed.landlordName === 'string' ? parsed.landlordName : '',
        aptAddress: typeof parsed.aptAddress === 'string' ? parsed.aptAddress : '',
        activeTab: ['las', 'lease', 'results'].includes(parsed.activeTab) ? parsed.activeTab : 'las'
      };
    } catch {
      return base;
    }
  }

  let state = loadState();
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function activeLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function fmt(str, vars) {
    return String(str).replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  }

  function populateAgreedSelect(t, statutoryMonths) {
    const sel = el('agreedMonths');
    if (!sel) return;
    const prev = String(state.agreedMonths || 0);
    sel.replaceChildren();
    sel.add(new Option(fmt(t.agreedAuto, { n: statutoryMonths }), '0'));
    for (let m = 1; m <= 12; m++) {
      sel.add(new Option(fmt(t.agreedCustom, { n: m }), String(m)));
    }
    sel.value = prev;
  }

  function setTab(tab) {
    state.activeTab = tab;
    const map = [
      ['las', 'tabLas', 'panelLas'],
      ['lease', 'tabLease', 'panelLease'],
      ['results', 'tabResults', 'panelResults']
    ];
    for (const [key, tabId, panelId] of map) {
      const active = key === tab;
      el(tabId)?.setAttribute('aria-selected', active ? 'true' : 'false');
      el(panelId)?.classList.toggle('is-active', active);
    }
    saveState();
  }

  function syncInputsFromState() {
    el('modeEmployer')?.classList.toggle('is-selected', state.initiator === 'employer');
    el('modeEmployee')?.classList.toggle('is-selected', state.initiator === 'employee');
    if (el('empStart')) el('empStart').value = state.empStart;
    if (el('empNoticeDate')) el('empNoticeDate').value = state.empNoticeDate;
    if (el('lasMonthEnd')) el('lasMonthEnd').checked = state.lasMonthEnd;
    if (el('leaseNoticeDate')) el('leaseNoticeDate').value = state.leaseNoticeDate;
    if (el('leaseType')) el('leaseType').value = state.leaseType;
    if (el('monthlyRent')) el('monthlyRent').value = state.monthlyRentSek;
    if (el('tenantName')) el('tenantName').value = state.tenantName;
    if (el('landlordName')) el('landlordName').value = state.landlordName;
    if (el('aptAddress')) el('aptAddress').value = state.aptAddress;
    setTab(state.activeTab);
  }

  function renderResults() {
    const code = activeLang();
    const t = messages[code];
    const res = calculateSchedule(state);

    populateAgreedSelect(t, res.statutoryLasMonths);

    // Highlight active statutory LAS tier
    const tierChips = document.querySelectorAll('#lasTierGrid .tier-chip');
    for (const chip of tierChips) {
      const key = chip.dataset.tier;
      const tier = LAS_TIERS.find(item => item.key === key);
      const isMatch = state.initiator === 'employer' && tier && tier.months === res.statutoryLasMonths;
      chip.classList.toggle('is-active', Boolean(isMatch));
      const strong = chip.querySelector('strong');
      if (strong && tier) strong.textContent = fmt(t.tierMo, { n: tier.months });
    }

    const empEndStr = res.empEnd ? formatISODate(res.empEnd) : '—';
    const leaseEndStr = res.leaseEnd ? formatISODate(res.leaseEnd) : '—';
    const cutoffStr = res.leaseCutoffCurrentMonth ? formatISODate(res.leaseCutoffCurrentMonth) : '—';

    el('resEmpEnd').textContent = empEndStr;
    el('stripEmpEnd').textContent = empEndStr;
    el('resLeaseEnd').textContent = leaseEndStr;
    el('stripLeaseEnd').textContent = leaseEndStr;

    if (res.tenure?.invalidOrder) {
      el('resEmpMeta').textContent = t.lasInvalidDates;
    } else if (res.isAgreedOverride) {
      el('resEmpMeta').textContent = fmt(t.lasAgreedNote, { n: res.effectiveLasMonths, s: res.statutoryLasMonths });
    } else if (res.initiator === 'employee') {
      el('resEmpMeta').textContent = fmt(t.lasEmployeeNote, { n: res.effectiveLasMonths });
    } else if (res.tenure) {
      el('resEmpMeta').textContent = fmt(t.tenureFmt, {
        y: res.tenure.years,
        m: res.tenure.months,
        n: res.effectiveLasMonths
      });
    } else {
      el('resEmpMeta').textContent = '';
    }

    el('resLeaseMeta').hidden = false;
    const ruleBase = res.leaseType === 'privatuthyrning' ? t.leaseRulePrivat : t.leaseRuleHyres;
    const [rulePart, cutoffPart] = ruleBase.split(' · ');
    el('resLeaseRuleText').textContent = rulePart || ruleBase;
    el('resLeaseCutoffText').textContent = fmt(cutoffPart || '{cutoff}', { cutoff: cutoffStr });

    let overlapShort = '—';
    let overlapFull = '—';
    let overlapSub = t.overlapNoRent;
    if (res.overlapDays !== null) {
      if (res.overlapDays > 0) {
        overlapShort = `+${res.overlapDays}d`;
        overlapFull = fmt(t.overlapPositive, { d: res.overlapDays });
        if (res.monthlyRentOre > 0) {
          overlapSub = fmt(t.overlapRentNote, { amount: formatSekFromOre(res.overlapRentOre, code) });
        }
      } else if (res.overlapDays === 0) {
        overlapShort = '0d';
        overlapFull = t.overlapZero;
        overlapSub = '';
      } else {
        const gap = Math.abs(res.overlapDays);
        overlapShort = `−${gap}d`;
        overlapFull = fmt(t.overlapGap, { d: gap });
        overlapSub = '';
      }
    }
    el('resOverlap').textContent = overlapFull;
    el('stripOverlap').textContent = overlapShort;
    el('resOverlapMeta').textContent = overlapSub;

    // Verdict
    const verdictEl = el('resVerdict');
    let verdictText = t.verdictEnterDates;
    let verdictWarn = false;
    if (res.tenure?.invalidOrder) {
      verdictText = t.verdictInvalidOrder;
      verdictWarn = true;
    } else if (res.empEnd && res.leaseEnd) {
      if (res.overlapDays < 0) {
        verdictText = fmt(t.verdictGapWarn, { d: Math.abs(res.overlapDays) });
        verdictWarn = true;
      } else if (res.overlapDays === 0) {
        verdictText = t.verdictPerfect;
      } else if (res.idealMissed && res.idealLeaseCutoffForEmpEnd && res.idealLeaseTargetEnd) {
        verdictText = fmt(t.verdictMissedCutoff, {
          cutoff: formatISODate(res.idealLeaseCutoffForEmpEnd),
          leaseEnd: leaseEndStr
        });
        verdictWarn = true;
      } else if (res.idealLeaseCutoffForEmpEnd && res.idealLeaseTargetEnd && res.overlapDays > 31) {
        verdictText = fmt(t.verdictSyncIdeal, {
          cutoff: formatISODate(res.idealLeaseCutoffForEmpEnd),
          targetEnd: formatISODate(res.idealLeaseTargetEnd)
        });
      } else {
        verdictText = fmt(t.verdictOverlapOk, { d: res.overlapDays });
      }
    }
    verdictEl.textContent = verdictText;
    verdictEl.classList.toggle('is-warn', verdictWarn);

    // Visual timeline proportions
    el('tlWorkDate').textContent = empEndStr;
    el('tlLeaseDate').textContent = leaseEndStr;
    const tlWorkBar = el('tlWorkBar');
    const tlLeaseBar = el('tlLeaseBar');
    if (res.empNotice && res.leaseNotice && res.empEnd && res.leaseEnd) {
      const minMs = Math.min(toUTCMs(res.empNotice), toUTCMs(res.leaseNotice));
      const maxMs = Math.max(toUTCMs(res.empEnd), toUTCMs(res.leaseEnd));
      const span = Math.max(1, maxMs - minMs);
      const wLeft = ((toUTCMs(res.empNotice) - minMs) / span) * 100;
      const wWidth = Math.max(6, ((toUTCMs(res.empEnd) - toUTCMs(res.empNotice)) / span) * 100);
      const lLeft = ((toUTCMs(res.leaseNotice) - minMs) / span) * 100;
      const lWidth = Math.max(6, ((toUTCMs(res.leaseEnd) - toUTCMs(res.leaseNotice)) / span) * 100);
      tlWorkBar.style.left = `${Math.min(94, wLeft).toFixed(1)}%`;
      tlWorkBar.style.width = `${Math.min(100 - wLeft, wWidth).toFixed(1)}%`;
      tlLeaseBar.style.left = `${Math.min(94, lLeft).toFixed(1)}%`;
      tlLeaseBar.style.width = `${Math.min(100 - lLeft, lWidth).toFixed(1)}%`;
    } else {
      tlWorkBar.style.left = '0%';
      tlWorkBar.style.width = '50%';
      tlLeaseBar.style.left = '0%';
      tlLeaseBar.style.width = '50%';
    }

    // Formal A4 Table & Swedish Letter
    el('docEmpStart').textContent = res.empStart ? formatISODate(res.empStart) : '—';
    el('docEmpNotice').textContent = res.empNotice ? formatISODate(res.empNotice) : '—';
    el('docEmpRule').textContent = res.tenure?.invalidOrder
      ? '—'
      : `${res.effectiveLasMonths} ${t.moUnit} (${res.initiator === 'employee' ? t.resignLabel : 'LAS 11 §'})`;
    el('docEmpEnd').textContent = empEndStr;
    el('docLeaseNotice').textContent = res.leaseNotice ? formatISODate(res.leaseNotice) : '—';
    el('docLeaseRule').textContent = res.leaseType === 'privatuthyrning'
      ? `Lag 2012:978 · 1 ${t.moUnit}`
      : `JB 12 kap. 4–5 §§ · 3 ${t.moUnit}`;
    el('docLeaseEndRule').textContent = res.leaseMonths === 1
      ? `1 ${t.calMoUnitSingle}`
      : `${res.leaseMonths} ${t.calMoUnit}`;
    el('docLeaseCutoff').textContent = cutoffStr;
    el('docLeaseEnd').textContent = leaseEndStr;
    el('docOverlapLine').textContent = overlapFull;
    el('docNoticeLetter').textContent = buildSwedishNoticeText(state, res);
  }

  function updateReviewBanner() {
    const banner = el('lawReviewBanner');
    if (banner) banner.hidden = !isLawReviewDue(LAW_META);
  }

  function translate() {
    const code = activeLang();
    const t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = 'ltr';
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    for (const id of ['language', 'help', 'close']) {
      el(id)?.setAttribute('aria-label', t[id]);
    }
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (t[key] !== undefined) node.textContent = t[key];
    }
    for (const node of document.querySelectorAll('[data-text-html]')) {
      const key = node.dataset.textHtml;
      if (t[key] !== undefined) node.innerHTML = t[key];
    }
    if (el('monthlyRent')) el('monthlyRent').placeholder = t.rentPlaceholder;
    el('moreApps')?.setAttribute('aria-label', t.moreAppsAria);
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'se-uppsagning', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    renderResults();
  }

  async function copyText(text, successMsg, failMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? successMsg : failMsg);
    } catch {
      showToast(failMsg);
    }
  }

  // Wire controls
  el('version').textContent = RELEASE;
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(LANG_KEY, choice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!choice) translate(); });

  el('help').onclick = () => dialog.showModal();
  el('tabLas').onclick = () => setTab('las');
  el('tabLease').onclick = () => setTab('lease');
  el('tabResults').onclick = () => setTab('results');

  el('modeEmployer').onclick = () => { state.initiator = 'employer'; syncInputsFromState(); renderResults(); saveState(); };
  el('modeEmployee').onclick = () => { state.initiator = 'employee'; syncInputsFromState(); renderResults(); saveState(); };

  const bindField = (id, key, transform = v => v) => {
    const node = el(id);
    if (!node) return;
    const handler = () => {
      state[key] = transform(node.type === 'checkbox' ? node.checked : node.value);
      renderResults();
      saveState();
    };
    node.addEventListener('input', handler);
    node.addEventListener('change', handler);
  };

  bindField('empStart', 'empStart');
  bindField('empNoticeDate', 'empNoticeDate');
  bindField('agreedMonths', 'agreedMonths', v => Number.parseInt(v, 10) || 0);
  bindField('lasMonthEnd', 'lasMonthEnd', Boolean);
  bindField('leaseNoticeDate', 'leaseNoticeDate');
  bindField('leaseType', 'leaseType');
  bindField('monthlyRent', 'monthlyRentSek', v => {
    const clean = String(v).replace(/[^\d.,]/g, '');
    const inp = el('monthlyRent');
    if (inp && inp.value !== clean) inp.value = clean;
    return clean;
  });
  bindField('tenantName', 'tenantName');
  bindField('landlordName', 'landlordName');
  bindField('aptAddress', 'aptAddress');

  el('alignLeaseBtn').onclick = () => {
    const t = messages[activeLang()];
    const res = calculateSchedule(state);
    if (!res.empEnd) return;
    const cutoff = latestNoticeDateForMonthEnd(res.empEnd, res.leaseMonths);
    const cutoffStr = formatISODate(cutoff);
    previousSnapshot = { ...state };
    state.leaseNoticeDate = cutoffStr;
    syncInputsFromState();
    renderResults();
    saveState();
    showToast(fmt(t.alignedToast, { date: cutoffStr }), () => {
      if (!previousSnapshot) return;
      state = { ...previousSnapshot };
      syncInputsFromState();
      renderResults();
      saveState();
      showToast(t.restored);
    });
  };

  el('loadSampleBtn').onclick = () => {
    const t = messages[activeLang()];
    previousSnapshot = { ...state };
    state = sampleState();
    syncInputsFromState();
    renderResults();
    saveState();
    showToast(t.sampleLoaded, () => {
      if (!previousSnapshot) return;
      state = { ...previousSnapshot };
      syncInputsFromState();
      renderResults();
      saveState();
      showToast(t.restored);
    });
  };

  el('resetBtn').onclick = () => {
    const t = messages[activeLang()];
    previousSnapshot = { ...state };
    state = defaultState();
    syncInputsFromState();
    renderResults();
    saveState();
    showToast(t.resetToast, () => {
      if (!previousSnapshot) return;
      state = { ...previousSnapshot };
      syncInputsFromState();
      renderResults();
      saveState();
      showToast(t.restored);
    });
  };

  let printRestore = null;
  const openFoldsForPrint = () => {
    const a4 = el('a4PreviewFold');
    const letter = el('letterFold');
    if (!printRestore) {
      printRestore = { a4: Boolean(a4?.open), letter: Boolean(letter?.open) };
    }
    if (a4) a4.open = true;
    if (letter) letter.open = true;
  };
  const restoreFoldsAfterPrint = () => {
    if (!printRestore) return;
    const a4 = el('a4PreviewFold');
    const letter = el('letterFold');
    if (a4) a4.open = printRestore.a4;
    if (letter) letter.open = printRestore.letter;
    printRestore = null;
  };
  window.addEventListener('beforeprint', openFoldsForPrint);
  window.addEventListener('afterprint', restoreFoldsAfterPrint);

  el('printBtn').onclick = () => {
    openFoldsForPrint();
    window.print();
  };

  el('copySummaryBtn').onclick = () => {
    const t = messages[activeLang()];
    const res = calculateSchedule(state);
    const leaseUnit = res.leaseMonths === 1 ? t.calMoUnitSingle : t.calMoUnit;
    const lines = [
      `SE LAS & Hyra (${LAW_META.taxYear})`,
      `${t.summaryLineWork}: ${res.empEnd ? formatISODate(res.empEnd) : '—'} (${res.effectiveLasMonths} ${t.moUnit})`,
      `${t.summaryLineLease}: ${res.leaseEnd ? formatISODate(res.leaseEnd) : '—'} (${res.leaseMonths} ${leaseUnit})`,
      `${t.summaryLineOverlap}: ${res.overlapDays !== null ? `${res.overlapDays} ${t.daysUnit}` : '—'}`
    ].join('\n');
    copyText(lines, t.summaryCopied, t.copyFailed);
  };

  el('copyLetterBtn').onclick = () => {
    const t = messages[activeLang()];
    const res = calculateSchedule(state);
    copyText(buildSwedishNoticeText(state, res), t.letterCopied, t.copyFailed);
  };

  const shareBtn = el('share');
  if (shareBtn) {
    shareBtn.onclick = async () => {
      const t = messages[activeLang()];
      const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
      const title = document.title;
      const summary = url ? `${t.shareSummary} ${url}` : t.shareSummary;
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share(url ? { title, text: t.shareSummary, url } : { title, text: t.shareSummary });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      copyText(summary, t.shareCopied, t.shareFailed);
    };
  }

  window.isSafeToReload = () => !dialog?.open;

  const desktopMq = window.matchMedia('(min-width: 960px)');
  const syncA4Fold = () => {
    const fold = el('a4PreviewFold');
    if (fold) fold.open = desktopMq.matches;
  };
  desktopMq.addEventListener?.('change', syncA4Fold);
  syncA4Fold();

  syncInputsFromState();
  updateReviewBanner();
  translate();
})();

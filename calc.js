'use strict';

// Pure Swedish statutory notice & lease date calculations (Date.UTC + integer öre).
const LAW_META = Object.freeze({
  region: 'SE',
  taxYear: '2025-2026',
  effectiveFrom: '2022-10-01',
  reviewDue: '2027-01-01',
  authority: 'Sveriges Riksdag · LAS (1982:80) 11 § & Jordabalken (1970:994) 12 kap. 4–5 §§',
  officialUrl: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-198280-om-anstallningsskydd_sfs-1982-80/'
});

const LAS_TIERS = Object.freeze([
  Object.freeze({ minYears: 0, maxYears: 2, months: 1, key: 'lt2' }),
  Object.freeze({ minYears: 2, maxYears: 4, months: 2, key: 'y2to4' }),
  Object.freeze({ minYears: 4, maxYears: 6, months: 3, key: 'y4to6' }),
  Object.freeze({ minYears: 6, maxYears: 8, months: 4, key: 'y6to8' }),
  Object.freeze({ minYears: 8, maxYears: 10, months: 5, key: 'y8to10' }),
  Object.freeze({ minYears: 10, maxYears: Infinity, months: 6, key: 'ge10' })
]);

const MS_PER_DAY = 86400000;

function todayISO(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isLawReviewDue(meta = LAW_META, now = new Date()) {
  const today = typeof now === 'string' ? now : todayISO(now);
  return Boolean(meta && meta.reviewDue && today >= meta.reviewDue);
}

function daysInMonthUTC(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function parseISODate(raw) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(raw ?? '').trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12) return null;
  const maxDay = daysInMonthUTC(year, month);
  if (day < 1 || day > maxDay) return null;
  return { year, month, day };
}

function toUTCMs(dateObj) {
  return Date.UTC(dateObj.year, dateObj.month - 1, dateObj.day);
}

function formatISODate(dateObj) {
  return `${String(dateObj.year).padStart(4, '0')}-${String(dateObj.month).padStart(2, '0')}-${String(dateObj.day).padStart(2, '0')}`;
}

function fromUTCMs(utcMs) {
  const d = new Date(utcMs);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate()
  };
}

function addMonthsUTC(dateObj, months) {
  const totalMonths = dateObj.year * 12 + (dateObj.month - 1) + months;
  const year = Math.floor(totalMonths / 12);
  const month = (totalMonths % 12) + 1;
  const maxDay = daysInMonthUTC(year, month);
  const day = Math.min(dateObj.day, maxDay);
  return { year, month, day };
}

function endOfMonthUTC(year, month) {
  return { year, month, day: daysInMonthUTC(year, month) };
}

function shiftYearMonth(year, month, deltaMonths) {
  const total = year * 12 + (month - 1) + deltaMonths;
  return {
    year: Math.floor(total / 12),
    month: ((total % 12) + 12) % 12 + 1
  };
}

function diffDaysUTC(startObj, endObj) {
  return Math.round((toUTCMs(endObj) - toUTCMs(startObj)) / MS_PER_DAY);
}

function computeTenure(startObj, refObj) {
  if (!startObj || !refObj) return null;
  if (toUTCMs(refObj) < toUTCMs(startObj)) {
    return { years: 0, months: 0, days: 0, invalidOrder: true };
  }
  let years = refObj.year - startObj.year;
  let months = refObj.month - startObj.month;
  let days = refObj.day - startObj.day;
  if (days < 0) {
    months -= 1;
    const prev = shiftYearMonth(refObj.year, refObj.month, -1);
    const prevDays = daysInMonthUTC(prev.year, prev.month);
    const clampedStartDay = Math.min(startObj.day, prevDays);
    days = refObj.day + (prevDays - clampedStartDay);
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days, invalidOrder: false };
}

function getLasEmployerMonths(completedYears) {
  const y = Math.max(0, Number(completedYears) || 0);
  for (let i = LAS_TIERS.length - 1; i >= 0; i--) {
    if (y >= LAS_TIERS[i].minYears) return LAS_TIERS[i].months;
  }
  return 1;
}

// 12 kap. 4-5 §§ JB / Lag (2012:978): whole calendar months counted from nearest månadsskifte.
function addCalendarMonthsFromMonthEnd(noticeObj, months) {
  const target = shiftYearMonth(noticeObj.year, noticeObj.month, months);
  return endOfMonthUTC(target.year, target.month);
}

// Latest date to deliver notice so lease ends on last day of targetEndObj's month.
function latestNoticeDateForMonthEnd(targetEndObj, leaseMonths) {
  const cutoffYm = shiftYearMonth(targetEndObj.year, targetEndObj.month, -leaseMonths);
  return endOfMonthUTC(cutoffYm.year, cutoffYm.month);
}

function parseSekToOre(raw) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    return Math.min(9999999900, Math.round(raw * 100));
  }
  const cleaned = String(raw ?? '').replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return 0;
  const lastDot = cleaned.lastIndexOf('.');
  const lastComma = cleaned.lastIndexOf(',');
  const sepIdx = Math.max(lastDot, lastComma);
  let normalized = cleaned;
  if (sepIdx !== -1) {
    const fracLen = cleaned.length - sepIdx - 1;
    if (fracLen <= 2) {
      normalized = cleaned.slice(0, sepIdx).replace(/[.,]/g, '') + '.' + cleaned.slice(sepIdx + 1);
    } else {
      normalized = cleaned.replace(/[.,]/g, '');
    }
  }
  const val = Number.parseFloat(normalized);
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.min(9999999900, Math.round(val * 100));
}

function formatSekFromOre(ore, lang = 'sv') {
  const wholeKr = Math.round(ore / 100);
  const absStr = String(Math.abs(wholeKr)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const sign = wholeKr < 0 ? '−' : '';
  return lang === 'sv' ? `${sign}${absStr} kr` : `${sign}${absStr} SEK`;
}

// Integer öre pro-rata overlap rent across each calendar month segment (zero drift).
function computeOverlapRentOre(empEndObj, leaseEndObj, monthlyRentOre) {
  if (!monthlyRentOre || monthlyRentOre <= 0) return 0;
  const startMs = toUTCMs(empEndObj) + MS_PER_DAY; // First day after employment ends
  const endMs = toUTCMs(leaseEndObj);
  if (endMs < startMs) return 0;
  let totalOre = 0;
  let cursorMs = startMs;
  while (cursorMs <= endMs) {
    const cur = fromUTCMs(cursorMs);
    const dim = daysInMonthUTC(cur.year, cur.month);
    const monthEndMs = toUTCMs(endOfMonthUTC(cur.year, cur.month));
    const segEndMs = Math.min(endMs, monthEndMs);
    const segDays = Math.round((segEndMs - cursorMs) / MS_PER_DAY) + 1;
    totalOre += Math.round((monthlyRentOre * segDays) / dim);
    cursorMs = segEndMs + MS_PER_DAY;
  }
  return totalOre;
}

function calculateSchedule(input) {
  const initiator = input.initiator === 'employee' ? 'employee' : 'employer';
  const empStart = parseISODate(input.empStart);
  const empNotice = parseISODate(input.empNoticeDate);
  const leaseNotice = parseISODate(input.leaseNoticeDate);
  const leaseType = input.leaseType === 'privatuthyrning' ? 'privatuthyrning' : 'hyresratt';
  const leaseMonths = leaseType === 'privatuthyrning' ? 1 : 3;
  const agreedMonths = Number.isInteger(input.agreedMonths) && input.agreedMonths >= 1 && input.agreedMonths <= 12
    ? input.agreedMonths
    : null;
  const lasMonthEnd = Boolean(input.lasMonthEnd);
  const monthlyRentOre = parseSekToOre(input.monthlyRentSek);

  const tenure = empStart && empNotice ? computeTenure(empStart, empNotice) : null;
  const statutoryLasMonths = initiator === 'employee'
    ? 1
    : (tenure && !tenure.invalidOrder ? getLasEmployerMonths(tenure.years) : 1);
  const effectiveLasMonths = agreedMonths ?? statutoryLasMonths;

  let empEnd = null;
  if (empNotice && !tenure?.invalidOrder) {
    const rawEnd = addMonthsUTC(empNotice, effectiveLasMonths);
    empEnd = lasMonthEnd ? endOfMonthUTC(rawEnd.year, rawEnd.month) : rawEnd;
  }

  const leaseCutoffCurrentMonth = leaseNotice ? endOfMonthUTC(leaseNotice.year, leaseNotice.month) : null;
  const leaseEnd = leaseNotice ? addCalendarMonthsFromMonthEnd(leaseNotice, leaseMonths) : null;

  let idealLeaseCutoffForEmpEnd = null;
  let idealLeaseTargetEnd = null;
  let idealMissed = false;
  if (empEnd) {
    idealLeaseTargetEnd = endOfMonthUTC(empEnd.year, empEnd.month);
    idealLeaseCutoffForEmpEnd = latestNoticeDateForMonthEnd(empEnd, leaseMonths);
    if (leaseNotice && toUTCMs(leaseNotice) > toUTCMs(idealLeaseCutoffForEmpEnd)) {
      idealMissed = true;
    }
  }

  let overlapDays = null;
  if (empEnd && leaseEnd) {
    overlapDays = diffDaysUTC(empEnd, leaseEnd);
  }

  const overlapRentOre = (empEnd && leaseEnd && overlapDays > 0 && monthlyRentOre > 0)
    ? computeOverlapRentOre(empEnd, leaseEnd, monthlyRentOre)
    : 0;

  return {
    initiator,
    empStart,
    empNotice,
    tenure,
    statutoryLasMonths,
    effectiveLasMonths,
    isAgreedOverride: agreedMonths !== null,
    lasMonthEnd,
    empEnd,
    leaseType,
    leaseMonths,
    leaseNotice,
    leaseCutoffCurrentMonth,
    leaseEnd,
    idealLeaseCutoffForEmpEnd,
    idealLeaseTargetEnd,
    idealMissed,
    overlapDays,
    monthlyRentOre,
    overlapRentOre
  };
}

function buildSwedishNoticeText(state, res) {
  const tenant = (state.tenantName || '').trim() || '[Hyresgästens namn]';
  const landlord = (state.landlordName || '').trim() || '[Hyresvärdens namn / bostadsbolag]';
  const address = (state.aptAddress || '').trim() || '[Lägenhetens adress & lägenhetsnummer]';
  const noticeStr = res.leaseNotice ? formatISODate(res.leaseNotice) : 'YYYY-MM-DD';
  const endStr = res.leaseEnd ? formatISODate(res.leaseEnd) : 'YYYY-MM-DD';
  const lawRef = res.leaseType === 'privatuthyrning'
    ? '3 § lagen (2012:978) om uthyrning av egen bostad (1 månads uppsägningstid)'
    : '12 kap. 4–5 §§ jordabalken (3 kalendermånaders uppsägningstid från närmaste månadsskifte)';

  return [
    'UPPSÄGNING AV HYRESAVTAL',
    '',
    `Datum: ${noticeStr}`,
    `Till: ${landlord}`,
    `Från: ${tenant}`,
    `Avser bostad: ${address}`,
    '',
    `Härmed säger jag upp mitt hyresavtal för ovanstående bostad för avflyttning.`,
    `Enligt ${lawRef} upphör hyresavtalet att gälla den ${endStr}.`,
    '',
    'Vänligen bekräfta mottagandet av denna uppsägning skriftligen samt meddela rutiner för nyckelåterlämning och slutbesiktning.',
    '',
    'Med vänlig hälsning,',
    tenant
  ].join('\n');
}

const SeUppsagningCalc = {
  LAW_META,
  LAS_TIERS,
  todayISO,
  isLawReviewDue,
  daysInMonthUTC,
  parseISODate,
  toUTCMs,
  formatISODate,
  addMonthsUTC,
  endOfMonthUTC,
  shiftYearMonth,
  diffDaysUTC,
  computeTenure,
  getLasEmployerMonths,
  addCalendarMonthsFromMonthEnd,
  latestNoticeDateForMonthEnd,
  parseSekToOre,
  formatSekFromOre,
  computeOverlapRentOre,
  calculateSchedule,
  buildSwedishNoticeText
};

if (typeof globalThis !== 'undefined') {
  globalThis.SeUppsagningCalc = SeUppsagningCalc;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SeUppsagningCalc;
}

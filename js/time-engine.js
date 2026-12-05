(function (root) {
  'use strict';

  const DEFAULT_DAY_ORDER = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์'];
  const THAI_WEEKDAY_BY_JS_DAY = {
    1: 'จันทร์',
    2: 'อังคาร',
    3: 'พุธ',
    4: 'พฤหัสบดี',
    5: 'ศุกร์'
  };
  const DAY_SHORT_TH = {
    'จันทร์': 'จ',
    'อังคาร': 'อ',
    'พุธ': 'พ',
    'พฤหัสบดี': 'พฤ',
    'ศุกร์': 'ศ'
  };
  const DAY_FULL_TH = {
    'จันทร์': 'วันจันทร์',
    'อังคาร': 'วันอังคาร',
    'พุธ': 'วันพุธ',
    'พฤหัสบดี': 'วันพฤหัสบดี',
    'ศุกร์': 'วันศุกร์'
  };
  const DAY_EN = {
    'จันทร์': 'Monday',
    'อังคาร': 'Tuesday',
    'พุธ': 'Wednesday',
    'พฤหัสบดี': 'Thursday',
    'ศุกร์': 'Friday'
  };
  const THAI_MONTHS_SHORT = [
    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
  ];

  function pad2(num) {
    return String(num).padStart(2, '0');
  }

  function getTodayDateString(date) {
    const d = date instanceof Date ? date : new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function getThaiWeekdayKey(date) {
    const d = date instanceof Date ? date : new Date();
    return THAI_WEEKDAY_BY_JS_DAY[d.getDay()] || null;
  }

  function formatMinutesHHMM(totalMins) {
    const m = Math.max(0, Math.floor(totalMins));
    const hh = Math.floor(m / 60);
    const mm = m % 60;
    return pad2(hh) + '.' + pad2(mm);
  }

  function formatMinutesColon(totalMins) {
    const m = Math.max(0, Math.floor(totalMins));
    const hh = Math.floor(m / 60);
    const mm = m % 60;
    return pad2(hh) + ':' + pad2(mm);
  }

  function getWeekDates(date) {
    const d = date instanceof Date ? new Date(date.getFullYear(), date.getMonth(), date.getDate()) : new Date();
    const jsDay = d.getDay(); // 0=Sun, 1=Mon ... 6=Sat
    const todayKey = getThaiWeekdayKey(d);
    const isWeekend = (jsDay === 0 || jsDay === 6);

    // On Sat (6) -> +2 days to upcoming Mon; on Sun (0) -> +1 day to upcoming Mon.
    // On Mon-Fri (1..5) -> subtract (jsDay - 1) to reach this week's Mon.
    let mondayOffset;
    if (jsDay === 6) mondayOffset = 2;
    else if (jsDay === 0) mondayOffset = 1;
    else mondayOffset = 1 - jsDay;

    const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + mondayOffset);
    const todayDateStr = getTodayDateString(d);

    const days = DEFAULT_DAY_ORDER.map(function (key, idx) {
      const target = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
      const iso = getTodayDateString(target);
      return {
        key: key,
        shortTh: DAY_SHORT_TH[key],
        fullTh: DAY_FULL_TH[key],
        en: DAY_EN[key],
        dateNum: target.getDate(),
        monthShortTh: THAI_MONTHS_SHORT[target.getMonth()],
        buddhistYearShort: String((target.getFullYear() + 543) % 100),
        dateStr: iso,
        isToday: !isWeekend && iso === todayDateStr
      };
    });

    const first = days[0];
    const last = days[days.length - 1];
    const weekRangeLabel = first.monthShortTh === last.monthShortTh
      ? (first.dateNum + '–' + last.dateNum + ' ' + first.monthShortTh + ' ' + (monday.getFullYear() + 543))
      : (first.dateNum + ' ' + first.monthShortTh + ' – ' + last.dateNum + ' ' + last.monthShortTh + ' ' + (monday.getFullYear() + 543));

    return {
      isWeekend: isWeekend,
      todayKey: todayKey,
      weekRangeLabel: weekRangeLabel,
      days: days
    };
  }

  function getPeriodTimeRange(item, bellPlans, planKey) {
    const plans = bellPlans || {};
    const plan = plans[planKey] || plans.plan1;
    const periods = plan && plan.periods ? plan.periods : {};

    if (item && item.type === 'break') {
      const breakKey = item.breakKey || (item.title && (item.title.indexOf('20') !== -1 || item.title.indexOf('สาย') !== -1) ? 'break1' : 'lunch');
      const br = periods[breakKey] || periods.lunch || periods.break1;
      const parts = (br.timeStr || '').split(' - ');
      const startStr = parts[0] ? parts[0].trim() : formatMinutesHHMM(br.start);
      const endStr = parts[1] ? parts[1].replace(/\s*น\.?$/, '').trim() : formatMinutesHHMM(br.end);
      return {
        start: br.start,
        end: br.end,
        startStr: startStr,
        endStr: endStr,
        timeStr: br.timeStr || (startStr + ' - ' + endStr + ' น.'),
        title: br.title || item.title || 'พัก',
        count: 0,
        label: breakKey === 'break1' ? 'พัก' : 'เที่ยง',
        periodText: br.title || item.title || 'พัก'
      };
    }

    let p1 = item && typeof item.periodStart === 'number' ? item.periodStart : null;
    let p2 = item && typeof item.periodEnd === 'number' ? item.periodEnd : null;

    if (p1 === null) {
      const pStr = (item && item.period) || '';
      const m = pStr.match(/คาบที่\s*(\d+)(?:\s*-\s*(\d+))?/);
      if (m) {
        p1 = parseInt(m[1], 10);
        p2 = m[2] ? parseInt(m[2], 10) : p1;
      } else {
        p1 = 1;
        p2 = 1;
      }
    }
    if (p2 === null) p2 = p1;

    const firstP = periods[p1] || periods['1'];
    const lastP = periods[p2] || firstP;
    const start = firstP.start;
    const end = lastP.end;
    const startStr = (firstP.timeStr || '').split(' - ')[0].trim() || formatMinutesHHMM(start);
    const endRaw = (lastP.timeStr || '').split(' - ')[1] || '';
    const endStr = endRaw.replace(/\s*น\.?$/, '').trim() || formatMinutesHHMM(end);
    const timeStr = startStr + ' - ' + endStr + ' น.';
    const count = Math.max(1, p2 - p1 + 1);
    const label = p1 === p2 ? String(p1) : (p1 + '-' + p2);
    const periodText = 'คาบที่ ' + label + ' (' + timeStr + ')';

    return {
      start: start,
      end: end,
      startStr: startStr,
      endStr: endStr,
      timeStr: timeStr,
      count: count,
      label: label,
      periodText: periodText
    };
  }

  function getDayBounds(bellPlans, planKey) {
    const plans = bellPlans || {};
    const plan = plans[planKey] || plans.plan1;
    const periods = plan && plan.periods ? plan.periods : {};
    const p1 = periods['1'] || periods[1];
    const p8 = periods['8'] || periods[8];
    const startMin = p1 ? p1.start : 500;
    const endMin = p8 ? p8.end : 970;
    return {
      startMin: startMin,
      endMin: endMin,
      totalMins: Math.max(1, endMin - startMin)
    };
  }

  function getDayRelation(selectedDayKey, nowDate, simOpts) {
    const sim = simOpts || {};
    if (sim.simMins !== null && sim.simMins !== undefined) {
      if (sim.simDayKey) {
        if (selectedDayKey === sim.simDayKey) return 'today';
        const selIdx = DEFAULT_DAY_ORDER.indexOf(selectedDayKey);
        const simIdx = DEFAULT_DAY_ORDER.indexOf(sim.simDayKey);
        if (selIdx !== -1 && simIdx !== -1) {
          return selIdx < simIdx ? 'past_day' : 'future_day';
        }
      }
      return 'today';
    }

    const todayKey = getThaiWeekdayKey(nowDate);
    if (!todayKey) return 'weekend';
    if (selectedDayKey === todayKey) return 'today';

    const selIdx = DEFAULT_DAY_ORDER.indexOf(selectedDayKey);
    const todayIdx = DEFAULT_DAY_ORDER.indexOf(todayKey);
    if (selIdx !== -1 && todayIdx !== -1) {
      return selIdx < todayIdx ? 'past_day' : 'future_day';
    }
    return 'future_day';
  }

  function formatCountdown(remainingSecs) {
    const secs = Math.max(0, Math.floor(remainingSecs || 0));
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) {
      return h + ':' + pad2(m) + ':' + pad2(s);
    }
    return pad2(m) + ':' + pad2(s);
  }

  function formatDurationThai(remainingSecs) {
    const totalMins = Math.max(1, Math.ceil((remainingSecs || 0) / 60));
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    if (h > 0 && m > 0) return h + ' ชม. ' + m + ' นาที';
    if (h > 0) return h + ' ชม.';
    return m + ' นาที';
  }

  function getActiveStatusLabel(item) {
    if (!item) return 'กำลังเรียน';
    if (item.type === 'break') return 'กำลังพัก';
    if (item.type === 'free') return 'คาบอิสระ';
    if (item.type === 'activity') return 'กิจกรรม';
    return 'กำลังเรียน';
  }

  function computeDayState(scheduleData, bellPlans, planKey, selectedDayKey, nowDate, simOpts) {
    const dayObj = scheduleData && scheduleData[selectedDayKey];
    const items = dayObj && Array.isArray(dayObj.items) ? dayObj.items : [];
    const bounds = getDayBounds(bellPlans, planKey);
    const relation = getDayRelation(selectedDayKey, nowDate, simOpts);
    const sim = simOpts || {};

    let currentTotalMins;
    let currentSeconds;
    if (sim.simMins !== null && sim.simMins !== undefined) {
      currentTotalMins = sim.simMins;
      currentSeconds = 0;
    } else {
      const d = nowDate instanceof Date ? nowDate : new Date();
      currentTotalMins = d.getHours() * 60 + d.getMinutes();
      currentSeconds = d.getSeconds();
    }

    const enriched = items.map(function (item, idx) {
      const timeInfo = getPeriodTimeRange(item, bellPlans, planKey);
      return {
        index: idx,
        item: item,
        timeInfo: timeInfo,
        status: 'neutral',
        remainingSecs: 0
      };
    });

    let completedPeriods = 0;
    const totalPeriods = 8;
    let nowNext = null;
    let currentTimeOffsetPct = null;

    if (relation !== 'today') {
      const first = enriched[0] || null;
      nowNext = {
        status: relation,
        currentItem: null,
        currentTimeInfo: null,
        nextItem: first ? first.item : null,
        nextTimeInfo: first ? first.timeInfo : null,
        remainingSecs: 0,
        statusLabel: ''
      };
      return {
        dayRelation: relation,
        currentTotalMins: currentTotalMins,
        currentSeconds: currentSeconds,
        dayBounds: bounds,
        currentTimeOffsetPct: null,
        completedPeriods: 0,
        totalPeriods: totalPeriods,
        progressPct: 0,
        items: enriched,
        nowNext: nowNext
      };
    }

    // relation === 'today'
    const exactNowSecs = currentTotalMins * 60 + currentSeconds;
    const exactMins = currentTotalMins + currentSeconds / 60;
    if (exactMins >= bounds.startMin && exactMins <= bounds.endMin) {
      currentTimeOffsetPct = ((exactMins - bounds.startMin) / bounds.totalMins) * 100;
    }

    let activeEntry = null;
    let nextEntry = null;

    for (let i = 0; i < enriched.length; i++) {
      const entry = enriched[i];
      if (currentTotalMins >= entry.timeInfo.end) {
        entry.status = 'completed';
        if (entry.item.type !== 'break') {
          completedPeriods += entry.timeInfo.count;
        }
      } else if (currentTotalMins >= entry.timeInfo.start && currentTotalMins < entry.timeInfo.end) {
        entry.status = 'in_progress';
        entry.remainingSecs = Math.max(0, entry.timeInfo.end * 60 - exactNowSecs);
        activeEntry = entry;
        nextEntry = enriched[i + 1] || null;
      } else {
        entry.status = 'pending';
        if (!activeEntry && !nextEntry) {
          nextEntry = entry;
        }
      }
    }

    const firstEntry = enriched[0] || null;
    const lastEntry = enriched[enriched.length - 1] || null;

    if (firstEntry && currentTotalMins < firstEntry.timeInfo.start) {
      nowNext = {
        status: 'before_school',
        currentItem: null,
        currentTimeInfo: null,
        nextItem: firstEntry.item,
        nextTimeInfo: firstEntry.timeInfo,
        remainingSecs: Math.max(0, firstEntry.timeInfo.start * 60 - exactNowSecs),
        statusLabel: 'เตรียมตัวเข้าเรียน'
      };
    } else if (lastEntry && currentTotalMins >= lastEntry.timeInfo.end) {
      nowNext = {
        status: 'after_school',
        currentItem: null,
        currentTimeInfo: null,
        nextItem: null,
        nextTimeInfo: null,
        remainingSecs: 0,
        statusLabel: 'เลิกเรียนแล้ว'
      };
    } else if (activeEntry) {
      nowNext = {
        status: 'in_progress',
        currentItem: activeEntry.item,
        currentTimeInfo: activeEntry.timeInfo,
        nextItem: nextEntry ? nextEntry.item : null,
        nextTimeInfo: nextEntry ? nextEntry.timeInfo : null,
        remainingSecs: activeEntry.remainingSecs,
        statusLabel: getActiveStatusLabel(activeEntry.item)
      };
    } else if (nextEntry) {
      nowNext = {
        status: 'before_school',
        currentItem: null,
        currentTimeInfo: null,
        nextItem: nextEntry.item,
        nextTimeInfo: nextEntry.timeInfo,
        remainingSecs: Math.max(0, nextEntry.timeInfo.start * 60 - exactNowSecs),
        statusLabel: 'คาบถัดไป'
      };
    }

    const progressPct = totalPeriods > 0 ? Math.round((completedPeriods / totalPeriods) * 100) : 0;

    return {
      dayRelation: relation,
      currentTotalMins: currentTotalMins,
      currentSeconds: currentSeconds,
      dayBounds: bounds,
      currentTimeOffsetPct: currentTimeOffsetPct,
      completedPeriods: completedPeriods,
      totalPeriods: totalPeriods,
      progressPct: progressPct,
      items: enriched,
      nowNext: nowNext
    };
  }

  function matchesFilter(item, filterValue) {
    if (!filterValue || filterValue === 'all') return true;
    if (!item) return false;
    if (filterValue === 'special_room') {
      return Boolean(item.isSpecialRoom);
    }
    if (filterValue.indexOf('category:') === 0) {
      const cat = filterValue.slice('category:'.length);
      return item.category === cat;
    }
    const haystack = [item.code, item.name, item.title, item.teacher, item.room]
      .filter(Boolean)
      .join(' ');
    return haystack.indexOf(filterValue) !== -1;
  }

  function resolveStoredBellPlan(storage, bellPlans, nowDate) {
    const today = getTodayDateString(nowDate);
    let planKey = 'plan1';
    try {
      if (storage) {
        const savedDate = storage.getItem('tarang69_plan_date');
        const savedPlan = storage.getItem('tarang69_plan_key');
        if (savedDate === today && savedPlan && bellPlans && bellPlans[savedPlan]) {
          planKey = savedPlan;
        } else {
          storage.setItem('tarang69_plan_date', today);
          storage.setItem('tarang69_plan_key', 'plan1');
        }
      }
    } catch (e) {
      planKey = 'plan1';
    }
    return planKey;
  }

  function saveBellPlan(storage, planKey, bellPlans, nowDate) {
    if (!bellPlans || !bellPlans[planKey]) return false;
    const today = getTodayDateString(nowDate);
    try {
      if (storage) {
        storage.setItem('tarang69_plan_date', today);
        storage.setItem('tarang69_plan_key', planKey);
      }
    } catch (e) {
      // Ignore storage quota / private mode errors
    }
    return true;
  }

  const api = {
    DEFAULT_DAY_ORDER: DEFAULT_DAY_ORDER,
    getTodayDateString: getTodayDateString,
    getThaiWeekdayKey: getThaiWeekdayKey,
    formatMinutesHHMM: formatMinutesHHMM,
    formatMinutesColon: formatMinutesColon,
    getWeekDates: getWeekDates,
    getPeriodTimeRange: getPeriodTimeRange,
    getDayBounds: getDayBounds,
    getDayRelation: getDayRelation,
    formatCountdown: formatCountdown,
    formatDurationThai: formatDurationThai,
    getActiveStatusLabel: getActiveStatusLabel,
    computeDayState: computeDayState,
    matchesFilter: matchesFilter,
    resolveStoredBellPlan: resolveStoredBellPlan,
    saveBellPlan: saveBellPlan
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.TarangTimeEngine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

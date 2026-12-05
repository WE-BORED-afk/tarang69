(function () {
  'use strict';

  const DAILY_PX_PER_MIN = 1.65;
  const DAILY_TOP_PAD = 10;
  const WEEK_PX_PER_MIN = 1.45;
  const WEEK_TOP_PAD = 12;
  const ENGINE = window.TarangTimeEngine;
  const ICONS = window.TarangIcons;

  const state = {
    data: null,
    view: 'daily',
    selectedDayKey: 'จันทร์',
    planKey: 'plan1',
    filterValue: 'all',
    theme: 'light',
    simMins: null,
    simDayKey: null,
    lastDateStr: ENGINE.getTodayDateString(new Date()),
    lastStateKey: '',
    hasInitialAutoScrolled: false,
    tickHandle: null
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getNowDate() {
    return new Date();
  }

  function getSimOpts() {
    return {
      simMins: state.simMins,
      simDayKey: state.simDayKey
    };
  }

  function getEffectiveTodayKey(nowDate) {
    if (state.simMins !== null && state.simDayKey) {
      return state.simDayKey;
    }
    return ENGINE.getThaiWeekdayKey(nowDate);
  }

  function readQueryParams() {
    const params = new URLSearchParams(window.location.search);
    const simParam = params.get('sim');
    if (simParam && /^\d{4}$/.test(simParam)) {
      const h = parseInt(simParam.slice(0, 2), 10);
      const m = parseInt(simParam.slice(2, 4), 10);
      if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
        state.simMins = h * 60 + m;
      }
    }

    const dayParam = params.get('day');
    if (dayParam && ENGINE.DEFAULT_DAY_ORDER.indexOf(dayParam) !== -1) {
      state.selectedDayKey = dayParam;
    } else {
      const todayKey = ENGINE.getThaiWeekdayKey(getNowDate());
      state.selectedDayKey = todayKey || 'จันทร์';
    }
    if (state.simMins !== null && !state.simDayKey) {
      state.simDayKey = state.selectedDayKey;
    }

    const viewParam = params.get('view');
    if (viewParam === 'table' || viewParam === 'week') {
      state.view = 'week';
    } else if (viewParam === 'daily') {
      state.view = 'daily';
    } else {
      state.view = window.innerWidth >= 1024 ? 'week' : 'daily';
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem('tarang69_theme');
    } catch (e) {}

    if (saved === 'dark' || saved === 'light') {
      state.theme = saved;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      state.theme = 'dark';
    } else {
      state.theme = 'light';
    }
    applyTheme();
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const btn = document.getElementById('btnThemeToggle');
    if (btn) {
      btn.innerHTML = state.theme === 'dark' ? ICONS.icon('sun', 18) : ICONS.icon('moon', 18);
      btn.setAttribute('aria-label', state.theme === 'dark' ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด');
      btn.title = state.theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด';
    }
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('tarang69_theme', state.theme);
    } catch (e) {}
    applyTheme();
  }

  async function loadScheduleData() {
    try {
      const res = await fetch('./data/schedule.json', { cache: 'no-cache' });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      // Fallback for file:// or offline cold start
    }
    return window.TARANG69_FALLBACK_DATA || null;
  }

  function getFilterOptions() {
    const opts = [
      { value: 'all', label: 'ทั้งหมด (ทุกวิชา)', shortLabel: 'กรองวิชา', cat: '' },
      { value: 'special_room', label: 'เฉพาะวิชาเดินเรียน (ห้องพิเศษ)', shortLabel: 'ห้องพิเศษ', cat: '' }
    ];
    if (state.data && Array.isArray(state.data.categories)) {
      state.data.categories.forEach(function (cat) {
        opts.push({
          value: 'category:' + cat.id,
          label: cat.label,
          shortLabel: cat.label,
          cat: cat.id
        });
      });
    }
    return opts;
  }

  function getActiveFilterOption() {
    const opts = getFilterOptions();
    return opts.find(function (o) { return o.value === state.filterValue; }) || opts[0];
  }

  function renderHeaderIcons() {
    const segDaily = document.getElementById('segBtnDaily');
    const segWeek = document.getElementById('segBtnWeek');
    if (segDaily) {
      segDaily.innerHTML = ICONS.icon('list', 15) + '<span>รายวัน</span>';
    }
    if (segWeek) {
      segWeek.innerHTML = ICONS.icon('calendarDays', 15) + '<span>สัปดาห์</span>';
    }

    const btnPrint = document.getElementById('btnPrint');
    if (btnPrint) btnPrint.innerHTML = ICONS.icon('printer', 17);

    const btnCloseSubject = document.getElementById('btnCloseSubjectModal');
    if (btnCloseSubject) btnCloseSubject.innerHTML = ICONS.icon('x', 18);

    const btnClosePlan = document.getElementById('btnClosePlanSheet');
    if (btnClosePlan) btnClosePlan.innerHTML = ICONS.icon('x', 18);

    const btnCloseFilter = document.getElementById('btnCloseFilterSheet');
    if (btnCloseFilter) btnCloseFilter.innerHTML = ICONS.icon('x', 18);

    const prevBtn = document.getElementById('btnPrevDay');
    if (prevBtn) prevBtn.innerHTML = ICONS.icon('chevronLeft', 18);

    const nextBtn = document.getElementById('btnNextDay');
    if (nextBtn) nextBtn.innerHTML = ICONS.icon('chevronRight', 18);
  }

  function updateControlsUI(nowDate) {
    const segDaily = document.getElementById('segBtnDaily');
    const segWeek = document.getElementById('segBtnWeek');
    const dailyView = document.getElementById('dailyView');
    const weeklyView = document.getElementById('weeklyView');

    if (state.view === 'daily') {
      if (segDaily) {
        segDaily.classList.add('is-active');
        segDaily.setAttribute('aria-selected', 'true');
      }
      if (segWeek) {
        segWeek.classList.remove('is-active');
        segWeek.setAttribute('aria-selected', 'false');
      }
      if (dailyView) dailyView.classList.remove('hidden');
      if (weeklyView) weeklyView.classList.add('hidden');
    } else {
      if (segDaily) {
        segDaily.classList.remove('is-active');
        segDaily.setAttribute('aria-selected', 'false');
      }
      if (segWeek) {
        segWeek.classList.add('is-active');
        segWeek.setAttribute('aria-selected', 'true');
      }
      if (dailyView) dailyView.classList.add('hidden');
      if (weeklyView) weeklyView.classList.remove('hidden');
    }

    // Today button highlight
    const btnToday = document.getElementById('btnToday');
    const effectiveToday = getEffectiveTodayKey(nowDate);
    if (btnToday) {
      const isAtToday = effectiveToday && state.selectedDayKey === effectiveToday;
      btnToday.classList.toggle('is-current-today', Boolean(isAtToday));
    }

    // Bell Plan trigger label
    const plan = state.data.bellPlans[state.planKey] || state.data.bellPlans.plan1;
    const btnPlan = document.getElementById('btnBellPlan');
    if (btnPlan && plan) {
      btnPlan.innerHTML =
        ICONS.icon('bell', 15) +
        '<span>' + escapeHtml(plan.shortName || plan.name) + '</span>' +
        ICONS.icon('chevronDown', 14);
    }

    // Filter pill button & active banner
    const btnFilter = document.getElementById('btnFilter');
    const activeOpt = getActiveFilterOption();
    const hasActiveFilter = state.filterValue !== 'all';
    if (btnFilter) {
      btnFilter.classList.toggle('has-filter', hasActiveFilter);
      btnFilter.innerHTML =
        ICONS.icon('filter', 15) +
        '<span class="filter-btn-label">' + escapeHtml(activeOpt.shortLabel) + '</span>' +
        '<span class="filter-btn-chevron">' + ICONS.icon('chevronDown', 14) + '</span>';
    }
    const filterBanner = document.getElementById('filterBanner');
    const filterBannerText = document.getElementById('filterBannerText');
    if (filterBanner && filterBannerText) {
      if (hasActiveFilter) {
        filterBannerText.textContent = 'กำลังกรอง: ' + activeOpt.label;
        filterBanner.classList.remove('hidden');
      } else {
        filterBanner.classList.add('hidden');
      }
    }

    // Sim badge
    const simPill = document.getElementById('simStatusPill');
    if (simPill) {
      if (state.simMins !== null) {
        const dayText = state.simDayKey ? (' · ' + state.simDayKey) : '';
        simPill.innerHTML =
          ICONS.icon('clock', 13) +
          '<span class="tabular-nums">โหมดจำลองเวลา ' +
          ENGINE.formatMinutesColon(state.simMins) +
          ' น.' + escapeHtml(dayText) + '</span>';
        simPill.classList.remove('hidden');
      } else {
        simPill.classList.add('hidden');
      }
    }

    // Print header
    const printPlanLabel = document.getElementById('printPlanLabel');
    if (printPlanLabel && plan) {
      printPlanLabel.textContent = plan.name + ' (' + plan.desc + ')';
    }
  }

  function renderWeekStrip(nowDate) {
    const container = document.getElementById('weekStrip');
    if (!container) return;

    const weekInfo = ENGINE.getWeekDates(nowDate);
    const effectiveToday = getEffectiveTodayKey(nowDate);

    let html = '';
    weekInfo.days.forEach(function (d) {
      const isToday = state.simMins !== null ? (d.key === effectiveToday) : d.isToday;
      const isSelected = d.key === state.selectedDayKey;
      const classes = ['week-day-btn'];
      if (isToday) classes.push('is-today');
      if (isSelected) classes.push('is-selected');

      html +=
        '<button type="button" class="' + classes.join(' ') + '"' +
        ' data-day="' + escapeHtml(d.key) + '"' +
        ' aria-pressed="' + (isSelected ? 'true' : 'false') + '"' +
        ' aria-label="' + escapeHtml(d.fullTh) + ' ที่ ' + d.dateNum + ' ' + escapeHtml(d.monthShortTh) + '">' +
        '<span class="week-day-label">' + escapeHtml(d.shortTh) + '</span>' +
        '<span class="week-day-num tabular-nums">' + d.dateNum + '</span>' +
        '<span class="week-day-dot" aria-hidden="true"></span>' +
        '</button>';
    });
    container.innerHTML = html;

    container.querySelectorAll('.week-day-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectDay(btn.getAttribute('data-day'));
      });
    });
  }

  function renderNowNextHtml(dayState, compactMode) {
    const nn = dayState.nowNext;
    if (!nn) return '';

    if (nn.status === 'in_progress' && nn.currentItem) {
      const cur = nn.currentItem;
      const curTime = nn.currentTimeInfo;
      const title = cur.type === 'break'
        ? (curTime.title || cur.title || 'ช่วงพัก')
        : (cur.name || cur.title || 'คาบเรียน');
      const periodLabel = cur.type === 'break'
        ? (curTime.title || 'ช่วงพัก')
        : ('คาบที่ ' + curTime.label);
      const countdown = ENGINE.formatCountdown(nn.remainingSecs);
      const showRoom = cur.isSpecialRoom && cur.room;

      let nextHtml = '';
      if (nn.nextItem && nn.nextTimeInfo) {
        const nName = nn.nextItem.type === 'break'
          ? (nn.nextTimeInfo.title || nn.nextItem.title || 'ช่วงพัก')
          : (nn.nextItem.name || nn.nextItem.title);
        const nRoom = nn.nextItem.isSpecialRoom ? (nn.nextItem.roomShort || nn.nextItem.room) : '';
        nextHtml =
          '<div class="now-next-divider"></div>' +
          '<div class="next-row">' +
            '<div class="next-row-left">' +
              '<span class="next-label">ถัดไป:</span>' +
              '<span class="next-name">' + escapeHtml(nName) + '</span>' +
              (nRoom ? '<span class="room-badge">' + ICONS.icon('mapPin', 11) + escapeHtml(nRoom) + '</span>' : '') +
            '</div>' +
            '<span class="next-time tabular-nums">' + escapeHtml(nn.nextTimeInfo.startStr) + ' น.</span>' +
          '</div>';
      } else {
        nextHtml =
          '<div class="now-next-divider"></div>' +
          '<div class="next-row"><span class="next-label">คาบสุดท้ายของวันนี้แล้ว</span></div>';
      }

      const isSubjectLike = cur.type !== 'break';
      const cat = isSubjectLike ? (cur.category || (cur.type === 'free' ? 'free' : 'activity')) : '';
      const cardAttr = isSubjectLike
        ? (' class="now-next-card has-subject-tint" data-cat="' + escapeHtml(cat) + '"')
        : ' class="now-next-card"';

      return (
        '<div' + cardAttr + '>' +
          '<div class="now-next-top">' +
            '<span class="status-pill is-live">' +
              '<span class="live-dot" aria-hidden="true"></span>' +
              '<span>' + escapeHtml(nn.statusLabel) + ' · ' + escapeHtml(periodLabel) + '</span>' +
            '</span>' +
            '<span class="countdown-badge tabular-nums">' +
              ICONS.icon('clock', 13) +
              '<span>เหลือ <span id="' + (compactMode ? 'weeklyLiveCountdown' : 'dailyLiveCountdown') + '">' + countdown + '</span></span>' +
            '</span>' +
          '</div>' +
          '<div class="now-subject-row">' +
            '<div style="min-width:0;flex:1;">' +
              '<h2 class="now-subject-title">' + escapeHtml(title) + '</h2>' +
              '<div class="now-subject-meta">' +
                '<span class="meta-chip tabular-nums">' + escapeHtml(curTime.timeStr) + '</span>' +
                (cur.code && cur.code !== '-' ? '<span class="meta-chip">' + escapeHtml(cur.code) + '</span>' : '') +
                (cur.teacher && cur.teacher !== '-' ? '<span class="meta-chip">' + ICONS.icon('user', 13) + escapeHtml(cur.teacher) + '</span>' : '') +
                (showRoom ? '<span class="room-badge">' + ICONS.icon('mapPin', 12) + escapeHtml(cur.room) + '</span>' : '') +
              '</div>' +
            '</div>' +
          '</div>' +
          nextHtml +
        '</div>'
      );
    }

    if (nn.status === 'before_school' && nn.nextItem && nn.nextTimeInfo) {
      const next = nn.nextItem;
      const nName = next.type === 'break'
        ? (nn.nextTimeInfo.title || next.title || 'ช่วงพัก')
        : (next.name || next.title);
      const durText = ENGINE.formatDurationThai(nn.remainingSecs);
      const showRoom = next.isSpecialRoom && next.room;

      const isSubjectLike = next.type !== 'break';
      const cat = isSubjectLike ? (next.category || (next.type === 'free' ? 'free' : 'activity')) : '';
      const cardAttr = isSubjectLike
        ? (' class="now-next-card has-subject-tint" data-cat="' + escapeHtml(cat) + '"')
        : ' class="now-next-card"';

      const headingPrefix = nn.statusLabel === 'คาบถัดไป' ? 'คาบถัดไป: ' : 'คาบแรก: ';
      return (
        '<div' + cardAttr + '>' +
          '<div class="now-next-top">' +
            '<span class="status-pill">' +
              ICONS.icon('sun', 14) +
              '<span>' + escapeHtml(nn.statusLabel) + '</span>' +
            '</span>' +
            '<span class="countdown-badge tabular-nums">' +
              ICONS.icon('clock', 13) +
              '<span>อีก ' + escapeHtml(durText) + '</span>' +
            '</span>' +
          '</div>' +
          '<h2 class="now-subject-title">' + headingPrefix + escapeHtml(nName) + '</h2>' +
          '<div class="now-subject-meta">' +
            '<span class="meta-chip tabular-nums">เริ่ม ' + escapeHtml(nn.nextTimeInfo.startStr) + ' น.</span>' +
            (next.teacher && next.teacher !== '-' ? '<span class="meta-chip">' + ICONS.icon('user', 13) + escapeHtml(next.teacher) + '</span>' : '') +
            (showRoom ? '<span class="room-badge">' + ICONS.icon('mapPin', 12) + escapeHtml(next.room) + '</span>' : '') +
          '</div>' +
        '</div>'
      );
    }

    if (nn.status === 'after_school') {
      return (
        '<div class="now-next-card">' +
          '<div class="now-next-top">' +
            '<span class="status-pill">' + ICONS.icon('check', 14) + '<span>สรุปวันนี้</span></span>' +
            '<span class="countdown-badge tabular-nums">8 / 8 คาบ</span>' +
          '</div>' +
          '<h2 class="now-subject-title">หมดคาบเรียนของวันนี้แล้ว</h2>' +
          '<div class="now-subject-meta"><span>พักผ่อนหรือเตรียมตัวสำหรับวันถัดไป</span></div>' +
        '</div>'
      );
    }

    if (nn.status === 'weekend') {
      const targetDayKey = compactMode ? 'จันทร์' : state.selectedDayKey;
      const targetDayObj = state.data.schedule[targetDayKey];
      const dayName = targetDayObj ? targetDayObj.name : 'วันจันทร์';
      const firstInfo = nn.nextItem && nn.nextTimeInfo
        ? 'คาบแรก' + dayName + ': ' + (nn.nextItem.name || '') + ' (' + nn.nextTimeInfo.startStr + ' น.)'
        : '';
      return (
        '<div class="now-next-card">' +
          '<div class="now-next-top">' +
            '<span class="status-pill">' + ICONS.icon('calendar', 14) + '<span>วันหยุดสุดสัปดาห์</span></span>' +
          '</div>' +
          '<h2 class="now-subject-title">วันนี้ไม่มีตารางเรียน</h2>' +
          (firstInfo ? '<div class="now-subject-meta"><span class="tabular-nums">' + escapeHtml(firstInfo) + '</span></div>' : '') +
        '</div>'
      );
    }

    // past_day or future_day
    const dayObj = state.data.schedule[state.selectedDayKey];
    const dayTitle = dayObj ? dayObj.name : state.selectedDayKey;
    const relText = nn.status === 'past_day' ? 'ตารางย้อนหลัง' : 'ตารางล่วงหน้า';
    const firstPeriodText = nn.nextItem && nn.nextTimeInfo
      ? ('คาบแรก: ' + (nn.nextItem.name || '') + ' · เริ่ม ' + nn.nextTimeInfo.startStr + ' น.')
      : '';

    return (
      '<div class="now-next-card">' +
        '<div class="now-next-top">' +
          '<span class="status-pill">' + ICONS.icon('calendar', 14) + '<span>' + escapeHtml(relText) + '</span></span>' +
          '<button type="button" class="filter-clear-btn" data-jump-today="1">กลับไปวันนี้</button>' +
        '</div>' +
        '<h2 class="now-subject-title">' + escapeHtml(dayTitle) + '</h2>' +
        (firstPeriodText ? '<div class="now-subject-meta"><span class="tabular-nums">' + escapeHtml(firstPeriodText) + '</span></div>' : '') +
      '</div>'
    );
  }

  function renderDailySidebar(dayState) {
    const nnContainer = document.getElementById('dailyNowNext');
    if (nnContainer) {
      nnContainer.innerHTML = renderNowNextHtml(dayState, false);
      const jumpBtn = nnContainer.querySelector('[data-jump-today]');
      if (jumpBtn) {
        jumpBtn.addEventListener('click', jumpToToday);
      }
    }

    const progCountEl = document.getElementById('sidebarProgressCount');
    const progBarEl = document.getElementById('sidebarProgressBar');
    if (progCountEl && progBarEl) {
      if (dayState.dayRelation === 'today') {
        progCountEl.textContent = dayState.completedPeriods + ' / ' + dayState.totalPeriods + ' คาบ (' + dayState.progressPct + '%)';
        progBarEl.style.width = dayState.progressPct + '%';
      } else if (dayState.dayRelation === 'past_day') {
        progCountEl.textContent = 'เรียนครบ 8 / 8 คาบ';
        progBarEl.style.width = '100%';
      } else {
        progCountEl.textContent = '0 / 8 คาบ (ยังไม่เริ่ม)';
        progBarEl.style.width = '0%';
      }
    }

    const specialListEl = document.getElementById('sidebarSpecialRooms');
    if (specialListEl) {
      const specials = dayState.items.filter(function (entry) {
        return entry.item && entry.item.isSpecialRoom;
      });
      if (specials.length === 0) {
        specialListEl.innerHTML = '<div class="modal-subtitle">วันนี้เรียนที่ห้องประจำตลอดวัน</div>';
      } else {
        let html = '';
        specials.forEach(function (entry) {
          html +=
            '<button type="button" class="special-room-item" data-item-index="' + entry.index + '">' +
              '<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;">' +
                escapeHtml(entry.item.name) +
              '</span>' +
              '<span class="room-badge">' + ICONS.icon('mapPin', 11) + escapeHtml(entry.item.roomShort || entry.item.room) + '</span>' +
            '</button>';
        });
        specialListEl.innerHTML = html;
        specialListEl.querySelectorAll('.special-room-item').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const idx = parseInt(btn.getAttribute('data-item-index'), 10);
            const found = dayState.items[idx];
            if (found) openSubjectModal(state.selectedDayKey, found);
          });
        });
      }
    }
  }

  function renderDailyTimeline(dayState, nowDate) {
    const dayObj = state.data.schedule[state.selectedDayKey];
    if (!dayObj) return;

    const weekInfo = ENGINE.getWeekDates(nowDate);
    const dayMeta = weekInfo.days.find(function (d) { return d.key === state.selectedDayKey; });

    const titleEl = document.getElementById('dailyCardTitle');
    const subEl = document.getElementById('dailyCardSub');
    const plan = state.data.bellPlans[state.planKey] || state.data.bellPlans.plan1;

    if (titleEl) {
      titleEl.textContent = dayObj.name + (dayMeta ? (' · ' + dayMeta.dateNum + ' ' + dayMeta.monthShortTh) : '');
    }
    if (subEl) {
      subEl.textContent = dayObj.en + ' · ' + (plan ? plan.shortName : '');
    }

    const canvas = document.getElementById('dailyTimelineCanvas');
    if (!canvas) return;

    const bounds = dayState.dayBounds;
    const totalHeight = Math.round(bounds.totalMins * DAILY_PX_PER_MIN) + DAILY_TOP_PAD + 14;
    canvas.style.height = totalHeight + 'px';

    // Build unique boundary tick minutes
    const tickMap = new Map();
    dayState.items.forEach(function (entry) {
      if (!tickMap.has(entry.timeInfo.start)) {
        tickMap.set(entry.timeInfo.start, entry.timeInfo.startStr);
      }
      if (!tickMap.has(entry.timeInfo.end)) {
        tickMap.set(entry.timeInfo.end, entry.timeInfo.endStr);
      }
    });

    let gridHtml = '';
    tickMap.forEach(function (label, minVal) {
      const topPx = DAILY_TOP_PAD + Math.round((minVal - bounds.startMin) * DAILY_PX_PER_MIN);
      gridHtml +=
        '<div class="timeline-grid-row" style="top:' + topPx + 'px;">' +
          '<span class="timeline-gutter-time tabular-nums">' + escapeHtml(label) + '</span>' +
          '<div class="timeline-hairline"></div>' +
        '</div>';
    });

    let eventsHtml = '<div class="timeline-events-layer">';
    const hasFilter = state.filterValue !== 'all';

    dayState.items.forEach(function (entry) {
      const item = entry.item;
      const t = entry.timeInfo;
      const topPx = DAILY_TOP_PAD + Math.round((t.start - bounds.startMin) * DAILY_PX_PER_MIN) + 2;
      const heightPx = Math.max(28, Math.round((t.end - t.start) * DAILY_PX_PER_MIN) - 4);
      const isMatch = ENGINE.matchesFilter(item, state.filterValue);

      if (item.type === 'break') {
        const cls = ['cal-break-block'];
        if (entry.status === 'completed') cls.push('is-completed');
        if (entry.status === 'in_progress') cls.push('is-active');
        if (hasFilter && !isMatch) cls.push('is-dimmed');

        const isLunch = item.breakKey === 'lunch';
        const iconHtml = isLunch ? ICONS.icon('utensils', 13) : ICONS.icon('coffee', 13);
        const rightContent = entry.status === 'in_progress'
          ? '<span class="event-live-countdown tabular-nums" id="timelineActiveCountdown">เหลือ ' + ENGINE.formatCountdown(entry.remainingSecs) + '</span>'
          : '<span class="tabular-nums">' + escapeHtml(t.timeStr) + '</span>';

        eventsHtml +=
          '<div class="' + cls.join(' ') + '" style="top:' + topPx + 'px;height:' + heightPx + 'px;">' +
            '<div class="break-label-group">' +
              iconHtml +
              '<span>' + escapeHtml(t.title || item.title) + '</span>' +
            '</div>' +
            rightContent +
          '</div>';
      } else {
        const cls = ['cal-event-block'];
        if (entry.status === 'completed') cls.push('is-completed');
        if (entry.status === 'in_progress') cls.push('is-active');
        if (hasFilter) {
          cls.push(isMatch ? 'is-highlighted' : 'is-dimmed');
        }

        const cat = item.category || (item.type === 'free' ? 'free' : 'activity');
        const showRoom = item.isSpecialRoom && item.room;
        const teacherOrCode = [
          item.code && item.code !== '-' ? item.code : '',
          item.teacher && item.teacher !== '-' ? item.teacher : ''
        ].filter(Boolean).join(' · ');

        const rightMeta = entry.status === 'in_progress'
          ? '<span class="event-live-countdown tabular-nums" id="timelineActiveCountdown">เหลือ ' + ENGINE.formatCountdown(entry.remainingSecs) + '</span>'
          : '<span class="event-time-span tabular-nums">' + escapeHtml(t.startStr + '–' + t.endStr) + '</span>';

        eventsHtml +=
          '<button type="button" class="' + cls.join(' ') + '"' +
          ' data-cat="' + escapeHtml(cat) + '"' +
          ' data-status="' + escapeHtml(entry.status) + '"' +
          ' data-item-index="' + entry.index + '"' +
          ' style="top:' + topPx + 'px;height:' + heightPx + 'px;">' +
            '<div class="event-top-row">' +
              '<div class="event-title-wrap">' +
                '<span class="event-period-num tabular-nums">คาบ ' + escapeHtml(t.label) + '</span>' +
                '<span class="event-name">' + escapeHtml(item.name) + '</span>' +
              '</div>' +
              '<div class="event-right-meta">' + rightMeta + '</div>' +
            '</div>' +
            '<div class="event-bottom-row">' +
              '<span class="event-teacher-code">' + escapeHtml(teacherOrCode || item.room || '') + '</span>' +
              (showRoom ? '<span class="event-room-pill">' + ICONS.icon('mapPin', 11) + escapeHtml(item.roomShort || item.room) + '</span>' : '') +
            '</div>' +
          '</button>';
      }
    });

    eventsHtml += '</div>';

    // Current-time red horizontal line
    let nowLineHtml = '';
    if (dayState.currentTimeOffsetPct !== null) {
      const topPx = DAILY_TOP_PAD + Math.round(((dayState.currentTotalMins + dayState.currentSeconds / 60) - bounds.startMin) * DAILY_PX_PER_MIN);
      const timeBadge = ENGINE.formatMinutesColon(dayState.currentTotalMins);
      nowLineHtml =
        '<div class="current-time-line" id="dailyCurrentTimeLine" style="top:' + topPx + 'px;" aria-hidden="true">' +
          '<span class="current-time-badge tabular-nums">' + escapeHtml(timeBadge) + '</span>' +
          '<span class="current-time-dot"></span>' +
          '<div class="current-time-rule"></div>' +
        '</div>';
    }

    canvas.innerHTML = gridHtml + eventsHtml + nowLineHtml;

    canvas.querySelectorAll('.cal-event-block').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx = parseInt(btn.getAttribute('data-item-index'), 10);
        const found = dayState.items[idx];
        if (found) openSubjectModal(state.selectedDayKey, found);
      });
    });
  }

  function renderWeeklyView(nowDate) {
    const weekSummaryEl = document.getElementById('weeklySummaryBar');
    const effectiveToday = getEffectiveTodayKey(nowDate);
    const summaryDayKey = effectiveToday || 'จันทร์';
    const summaryDayState = ENGINE.computeDayState(
      state.data.schedule,
      state.data.bellPlans,
      state.planKey,
      summaryDayKey,
      nowDate,
      getSimOpts()
    );

    if (weekSummaryEl) {
      weekSummaryEl.innerHTML = renderNowNextHtml(summaryDayState, true);
      const jumpBtn = weekSummaryEl.querySelector('[data-jump-today]');
      if (jumpBtn) jumpBtn.addEventListener('click', jumpToToday);
    }

    const shell = document.getElementById('weeklyGridShell');
    if (!shell) return;

    const weekInfo = ENGINE.getWeekDates(nowDate);
    const bounds = ENGINE.getDayBounds(state.data.bellPlans, state.planKey);
    const totalHeight = Math.round(bounds.totalMins * WEEK_PX_PER_MIN) + WEEK_TOP_PAD + 14;
    const plan = state.data.bellPlans[state.planKey] || state.data.bellPlans.plan1;
    const periods = plan.periods;

    // Header row
    let headerHtml = '<div class="weekly-header-row"><div class="weekly-corner">เวลา</div>';
    weekInfo.days.forEach(function (d) {
      const isToday = state.simMins !== null ? (d.key === effectiveToday) : d.isToday;
      headerHtml +=
        '<div class="weekly-day-head' + (isToday ? ' is-today' : '') + '">' +
          '<span>' + escapeHtml(d.fullTh) + '</span>' +
          '<span class="weekly-day-date-pill tabular-nums">' + d.dateNum + '</span>' +
        '</div>';
    });
    headerHtml += '</div>';

    // Collect boundary ticks from active plan
    const tickMap = new Map();
    Object.keys(periods).forEach(function (k) {
      const p = periods[k];
      if (!p) return;
      const parts = (p.timeStr || '').split(' - ');
      const sLabel = parts[0] ? parts[0].trim() : ENGINE.formatMinutesHHMM(p.start);
      const eLabel = parts[1] ? parts[1].replace(/\s*น\.?$/, '').trim() : ENGINE.formatMinutesHHMM(p.end);
      if (!tickMap.has(p.start)) tickMap.set(p.start, sLabel);
      if (!tickMap.has(p.end)) tickMap.set(p.end, eLabel);
    });

    // Time gutter
    let gutterHtml = '<div class="weekly-time-gutter" style="height:' + totalHeight + 'px;">';
    tickMap.forEach(function (label, minVal) {
      const topPx = WEEK_TOP_PAD + Math.round((minVal - bounds.startMin) * WEEK_PX_PER_MIN);
      gutterHtml += '<div class="weekly-gutter-tick tabular-nums" style="top:' + topPx + 'px;">' + escapeHtml(label) + '</div>';
    });
    gutterHtml += '</div>';

    // Shared horizontal grid lines inside columns
    let linesHtml = '';
    tickMap.forEach(function (_label, minVal) {
      const topPx = WEEK_TOP_PAD + Math.round((minVal - bounds.startMin) * WEEK_PX_PER_MIN);
      linesHtml += '<div class="weekly-grid-line" style="top:' + topPx + 'px;"></div>';
    });

    // Break bands spanning all 5 day columns
    let breaksHtml = '';
    ['break1', 'lunch'].forEach(function (bkKey) {
      const br = periods[bkKey];
      if (!br) return;
      const topPx = WEEK_TOP_PAD + Math.round((br.start - bounds.startMin) * WEEK_PX_PER_MIN);
      const heightPx = Math.max(24, Math.round((br.end - br.start) * WEEK_PX_PER_MIN));
      const iconHtml = bkKey === 'lunch' ? ICONS.icon('utensils', 13) : ICONS.icon('coffee', 13);
      breaksHtml +=
        '<div class="weekly-break-band" style="top:' + topPx + 'px;height:' + heightPx + 'px;">' +
          iconHtml +
          '<span>' + escapeHtml(br.title) + '</span>' +
          '<span class="tabular-nums">(' + escapeHtml(br.timeStr) + ')</span>' +
        '</div>';
    });

    // 5 day columns
    const hasFilter = state.filterValue !== 'all';
    let colsHtml = '';
    weekInfo.days.forEach(function (d) {
      const isToday = state.simMins !== null ? (d.key === effectiveToday) : d.isToday;
      const dState = ENGINE.computeDayState(
        state.data.schedule,
        state.data.bellPlans,
        state.planKey,
        d.key,
        nowDate,
        getSimOpts()
      );

      let itemsHtml = '';
      dState.items.forEach(function (entry) {
        if (entry.item.type === 'break') return;
        const item = entry.item;
        const t = entry.timeInfo;
        const topPx = WEEK_TOP_PAD + Math.round((t.start - bounds.startMin) * WEEK_PX_PER_MIN) + 2;
        const heightPx = Math.max(46, Math.round((t.end - t.start) * WEEK_PX_PER_MIN) - 4);
        const cat = item.category || (item.type === 'free' ? 'free' : 'activity');
        const isMatch = ENGINE.matchesFilter(item, state.filterValue);

        const cls = ['weekly-event-block'];
        if (entry.status === 'in_progress') cls.push('is-active');
        if (hasFilter) {
          cls.push(isMatch ? 'is-highlighted' : 'is-dimmed');
        }

        const subLine = item.teacher && item.teacher !== '-'
          ? item.teacher
          : (item.code && item.code !== '-' ? item.code : '');

        itemsHtml +=
          '<button type="button" class="' + cls.join(' ') + '"' +
          ' data-cat="' + escapeHtml(cat) + '"' +
          ' data-day-key="' + escapeHtml(d.key) + '"' +
          ' data-item-index="' + entry.index + '"' +
          ' style="top:' + topPx + 'px;height:' + heightPx + 'px;">' +
            '<div style="min-width:0;">' +
              '<div class="wk-subj-name">' + escapeHtml(item.name) + '</div>' +
              (subLine ? '<div class="wk-subj-sub">' + escapeHtml(subLine) + '</div>' : '') +
            '</div>' +
            (item.isSpecialRoom
              ? '<div class="wk-room-tag">' + ICONS.icon('mapPin', 10) + '<span>' + escapeHtml(item.roomShort || item.room) + '</span></div>'
              : '') +
          '</button>';
      });

      // Red current-time line ONLY in Today's column when within school hours
      let colNowLine = '';
      if (isToday && dState.currentTimeOffsetPct !== null) {
        const nowTop = WEEK_TOP_PAD + Math.round(((dState.currentTotalMins + dState.currentSeconds / 60) - bounds.startMin) * WEEK_PX_PER_MIN);
        colNowLine =
          '<div class="weekly-now-line" style="top:' + nowTop + 'px;" aria-hidden="true">' +
            '<span class="weekly-now-dot"></span>' +
            '<div class="weekly-now-rule"></div>' +
          '</div>';
      }

      colsHtml +=
        '<div class="weekly-day-col' + (isToday ? ' is-today' : '') + '" style="height:' + totalHeight + 'px;">' +
          linesHtml +
          itemsHtml +
          colNowLine +
        '</div>';
    });

    shell.innerHTML =
      headerHtml +
      '<div class="weekly-body" style="height:' + totalHeight + 'px;">' +
        gutterHtml +
        colsHtml +
        breaksHtml +
      '</div>';

    shell.querySelectorAll('.weekly-event-block').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const dayKey = btn.getAttribute('data-day-key');
        const idx = parseInt(btn.getAttribute('data-item-index'), 10);
        const dState = ENGINE.computeDayState(
          state.data.schedule,
          state.data.bellPlans,
          state.planKey,
          dayKey,
          nowDate,
          getSimOpts()
        );
        if (dState.items[idx]) openSubjectModal(dayKey, dState.items[idx]);
      });
    });

    // Render Mobile Grouped 5-Day Agenda (< 768px)
    const mobileAgenda = document.getElementById('weeklyMobileAgenda');
    if (mobileAgenda) {
      let agendaHtml = '';
      weekInfo.days.forEach(function (d) {
        const isToday = state.simMins !== null ? (d.key === effectiveToday) : d.isToday;
        const dState = ENGINE.computeDayState(
          state.data.schedule,
          state.data.bellPlans,
          state.planKey,
          d.key,
          nowDate,
          getSimOpts()
        );

        let rowsHtml = '';
        dState.items.forEach(function (entry) {
          if (entry.item.type === 'break') return;
          const item = entry.item;
          const t = entry.timeInfo;
          const cat = item.category || (item.type === 'free' ? 'free' : 'activity');
          const isMatch = ENGINE.matchesFilter(item, state.filterValue);

          const cls = ['agenda-item-row'];
          if (entry.status === 'in_progress') cls.push('is-active');
          if (entry.status === 'completed') cls.push('is-completed');
          if (hasFilter) cls.push(isMatch ? 'is-highlighted' : 'is-dimmed');

          const subParts = [
            item.teacher && item.teacher !== '-' ? item.teacher : '',
            item.code && item.code !== '-' ? item.code : ''
          ].filter(Boolean).join(' · ');

          const rightBadge = entry.status === 'in_progress'
            ? '<span class="event-live-countdown tabular-nums" id="agendaActiveCountdown">เหลือ ' + ENGINE.formatCountdown(entry.remainingSecs) + '</span>'
            : '<span class="agenda-time tabular-nums">' + escapeHtml(t.startStr + '–' + t.endStr) + '</span>';

          rowsHtml +=
            '<button type="button" class="' + cls.join(' ') + '"' +
            ' data-cat="' + escapeHtml(cat) + '"' +
            ' data-day-key="' + escapeHtml(d.key) + '"' +
            ' data-item-index="' + entry.index + '">' +
              '<div class="agenda-item-left">' +
                '<div class="agenda-title-line">' +
                  '<span class="event-period-num tabular-nums">คาบ ' + escapeHtml(t.label) + '</span>' +
                  '<span class="agenda-subj-name">' + escapeHtml(item.name) + '</span>' +
                '</div>' +
                '<div class="agenda-sub-line">' +
                  (subParts ? '<span>' + escapeHtml(subParts) + '</span>' : '') +
                  (item.isSpecialRoom ? '<span class="event-room-pill">' + ICONS.icon('mapPin', 11) + escapeHtml(item.roomShort || item.room) + '</span>' : '') +
                '</div>' +
              '</div>' +
              '<div class="agenda-item-right">' + rightBadge + '</div>' +
            '</button>';
        });

        agendaHtml +=
          '<section class="agenda-day-section" aria-label="' + escapeHtml(d.fullTh) + '">' +
            '<button type="button" class="agenda-day-header' + (isToday ? ' is-today' : '') + '" data-open-day="' + escapeHtml(d.key) + '">' +
              '<span class="agenda-day-name">' + escapeHtml(d.fullTh) + '</span>' +
              '<span class="agenda-day-date tabular-nums">' + d.dateNum + ' ' + escapeHtml(d.monthShortTh) + (isToday ? ' · วันนี้' : '') + '</span>' +
            '</button>' +
            '<div class="agenda-items-list">' + rowsHtml + '</div>' +
          '</section>';
      });

      mobileAgenda.innerHTML = agendaHtml;

      mobileAgenda.querySelectorAll('.agenda-day-header').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.selectedDayKey = btn.getAttribute('data-open-day');
          switchView('daily');
        });
      });

      mobileAgenda.querySelectorAll('.agenda-item-row').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const dayKey = btn.getAttribute('data-day-key');
          const idx = parseInt(btn.getAttribute('data-item-index'), 10);
          const dState = ENGINE.computeDayState(
            state.data.schedule,
            state.data.bellPlans,
            state.planKey,
            dayKey,
            nowDate,
            getSimOpts()
          );
          if (dState.items[idx]) openSubjectModal(dayKey, dState.items[idx]);
        });
      });
    }
  }

  function getStateKeyDay(nowDate) {
    const effectiveToday = getEffectiveTodayKey(nowDate);
    return state.view === 'week' ? (effectiveToday || 'จันทร์') : state.selectedDayKey;
  }

  function renderApp() {
    if (!state.data) return;
    const nowDate = getNowDate();

    updateControlsUI(nowDate);
    renderWeekStrip(nowDate);

    const dayState = ENGINE.computeDayState(
      state.data.schedule,
      state.data.bellPlans,
      state.planKey,
      state.selectedDayKey,
      nowDate,
      getSimOpts()
    );

    renderDailySidebar(dayState);
    renderDailyTimeline(dayState, nowDate);
    renderWeeklyView(nowDate);

    const keyDay = getStateKeyDay(nowDate);
    const keyState = keyDay === state.selectedDayKey
      ? dayState
      : ENGINE.computeDayState(
          state.data.schedule,
          state.data.bellPlans,
          state.planKey,
          keyDay,
          nowDate,
          getSimOpts()
        );
    if (keyState.nowNext) {
      const curName = keyState.nowNext.currentItem ? (keyState.nowNext.currentItem.name || keyState.nowNext.currentItem.title) : '';
      state.lastStateKey = keyDay + '|' + state.planKey + '|' + keyState.nowNext.status + '|' + curName;
    }

    if (!state.hasInitialAutoScrolled && state.view === 'daily') {
      state.hasInitialAutoScrolled = true;
      scrollToCurrentOrActive();
    }
  }

  function scrollToCurrentOrActive() {
    if (state.view !== 'daily') return;
    const target = document.getElementById('dailyCurrentTimeLine') ||
      document.querySelector('#dailyTimelineCanvas .is-active') ||
      document.querySelector('#dailyTimelineCanvas [data-status="pending"]');
    if (target && typeof target.scrollIntoView === 'function') {
      setTimeout(function () {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    }
  }

  function switchView(newView) {
    if (newView !== 'daily' && newView !== 'week') return;
    state.view = newView;
    renderApp();
  }

  function selectDay(dayKey) {
    if (ENGINE.DEFAULT_DAY_ORDER.indexOf(dayKey) === -1) return;
    state.selectedDayKey = dayKey;
    renderApp();
  }

  function prevDay() {
    const order = ENGINE.DEFAULT_DAY_ORDER;
    const idx = order.indexOf(state.selectedDayKey);
    const nextIdx = idx > 0 ? idx - 1 : order.length - 1;
    selectDay(order[nextIdx]);
  }

  function nextDay() {
    const order = ENGINE.DEFAULT_DAY_ORDER;
    const idx = order.indexOf(state.selectedDayKey);
    const nextIdx = idx < order.length - 1 ? idx + 1 : 0;
    selectDay(order[nextIdx]);
  }

  function jumpToToday() {
    const nowDate = getNowDate();
    const todayKey = getEffectiveTodayKey(nowDate);
    state.selectedDayKey = todayKey || 'จันทร์';
    renderApp();
    scrollToCurrentOrActive();
  }

  function setFilter(val) {
    state.filterValue = val || 'all';
    renderApp();
  }

  function openFilterSheet() {
    const modal = document.getElementById('filterModal');
    const list = document.getElementById('filterOptionsList');
    if (!modal || !list || !state.data) return;

    const opts = getFilterOptions();
    let html = '';
    opts.forEach(function (opt) {
      const isSelected = opt.value === state.filterValue;
      const dotHtml = opt.cat
        ? '<span class="filter-cat-dot" data-cat="' + escapeHtml(opt.cat) + '" aria-hidden="true"></span>'
        : '';
      html +=
        '<button type="button" class="plan-option-btn' + (isSelected ? ' is-selected' : '') + '" data-filter-val="' + escapeHtml(opt.value) + '">' +
          '<div class="filter-option-left">' +
            dotHtml +
            '<div class="plan-option-title">' + escapeHtml(opt.label) + '</div>' +
          '</div>' +
          '<div class="plan-option-right">' +
            (isSelected ? '<span class="plan-check">' + ICONS.icon('check', 18) + '</span>' : '') +
          '</div>' +
        '</button>';
    });
    list.innerHTML = html;

    list.querySelectorAll('.plan-option-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setFilter(btn.getAttribute('data-filter-val'));
        closeFilterSheet();
      });
    });

    modal.classList.remove('hidden');
    requestAnimationFrame(function () {
      modal.classList.add('is-open');
    });
  }

  function closeFilterSheet() {
    const modal = document.getElementById('filterModal');
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.remove('is-open');
    setTimeout(function () {
      modal.classList.add('hidden');
    }, 200);
  }

  function openSubjectModal(dayKey, entry) {
    const modal = document.getElementById('subjectModal');
    if (!modal || !entry || !entry.item) return;

    const item = entry.item;
    const t = entry.timeInfo;
    const dayObj = state.data.schedule[dayKey];
    const cat = item.category || (item.type === 'free' ? 'free' : 'activity');

    document.getElementById('modalDayKicker').textContent = (dayObj ? dayObj.name : dayKey) + ' · ' + (t.periodText || '');
    document.getElementById('modalTitle').textContent = item.name || '-';
    document.getElementById('modalSub').textContent = t.timeStr || '';

    const box = document.getElementById('modalSubjectBox');
    box.setAttribute('data-cat', cat);
    document.getElementById('modalCode').textContent = item.code && item.code !== '-' ? item.code : 'ไม่มีรหัสวิชา';
    document.getElementById('modalName').textContent = item.name || '-';

    document.getElementById('modalTeacher').textContent = item.teacher && item.teacher !== '-' ? item.teacher : 'ไม่ระบุ';
    document.getElementById('modalRoom').textContent = item.room || 'ห้องเรียนปกติ';

    const roomCell = document.getElementById('modalRoomCell');
    if (roomCell) {
      roomCell.classList.toggle('is-special', Boolean(item.isSpecialRoom));
    }

    modal.classList.remove('hidden');
    requestAnimationFrame(function () {
      modal.classList.add('is-open');
    });
  }

  function closeSubjectModal() {
    const modal = document.getElementById('subjectModal');
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.remove('is-open');
    setTimeout(function () {
      modal.classList.add('hidden');
    }, 200);
  }

  function openPlanSheet() {
    const modal = document.getElementById('planModal');
    const list = document.getElementById('planOptionsList');
    if (!modal || !list || !state.data) return;

    let html = '';
    Object.keys(state.data.bellPlans).forEach(function (key) {
      const plan = state.data.bellPlans[key];
      const isSelected = key === state.planKey;
      html +=
        '<button type="button" class="plan-option-btn' + (isSelected ? ' is-selected' : '') + '" data-plan-key="' + escapeHtml(key) + '">' +
          '<div>' +
            '<div class="plan-option-title">' + escapeHtml(plan.name) + '</div>' +
            '<div class="plan-option-desc tabular-nums">' + escapeHtml(plan.desc) + '</div>' +
          '</div>' +
          '<div class="plan-option-right">' +
            '<span class="plan-tag">' + escapeHtml(plan.tag || '') + '</span>' +
            (isSelected ? '<span class="plan-check">' + ICONS.icon('check', 18) + '</span>' : '') +
          '</div>' +
        '</button>';
    });
    list.innerHTML = html;

    list.querySelectorAll('.plan-option-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = btn.getAttribute('data-plan-key');
        selectBellPlan(key);
        closePlanSheet();
      });
    });

    modal.classList.remove('hidden');
    requestAnimationFrame(function () {
      modal.classList.add('is-open');
    });
  }

  function closePlanSheet() {
    const modal = document.getElementById('planModal');
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.remove('is-open');
    setTimeout(function () {
      modal.classList.add('hidden');
    }, 200);
  }

  function selectBellPlan(planKey) {
    if (!state.data || !state.data.bellPlans[planKey]) return;
    state.planKey = planKey;
    ENGINE.saveBellPlan(window.localStorage, planKey, state.data.bellPlans, getNowDate());
    renderApp();
  }

  function isAnyModalOpen() {
    const sModal = document.getElementById('subjectModal');
    const pModal = document.getElementById('planModal');
    const fModal = document.getElementById('filterModal');
    return Boolean(
      (sModal && !sModal.classList.contains('hidden')) ||
      (pModal && !pModal.classList.contains('hidden')) ||
      (fModal && !fModal.classList.contains('hidden'))
    );
  }

  function bindEvents() {
    const segDaily = document.getElementById('segBtnDaily');
    const segWeek = document.getElementById('segBtnWeek');
    if (segDaily) segDaily.addEventListener('click', function () { switchView('daily'); });
    if (segWeek) segWeek.addEventListener('click', function () { switchView('week'); });

    const btnToday = document.getElementById('btnToday');
    if (btnToday) btnToday.addEventListener('click', jumpToToday);

    const btnBellPlan = document.getElementById('btnBellPlan');
    if (btnBellPlan) btnBellPlan.addEventListener('click', openPlanSheet);

    const btnFilter = document.getElementById('btnFilter');
    if (btnFilter) btnFilter.addEventListener('click', openFilterSheet);

    const btnTheme = document.getElementById('btnThemeToggle');
    if (btnTheme) btnTheme.addEventListener('click', toggleTheme);

    const btnPrint = document.getElementById('btnPrint');
    if (btnPrint) btnPrint.addEventListener('click', function () { window.print(); });

    const filterClearBtn = document.getElementById('btnClearFilter');
    if (filterClearBtn) {
      filterClearBtn.addEventListener('click', function () {
        setFilter('all');
      });
    }

    const btnPrevDay = document.getElementById('btnPrevDay');
    const btnNextDay = document.getElementById('btnNextDay');
    if (btnPrevDay) btnPrevDay.addEventListener('click', prevDay);
    if (btnNextDay) btnNextDay.addEventListener('click', nextDay);

    // Subject modal close
    const subjModal = document.getElementById('subjectModal');
    const subjBackdrop = document.getElementById('subjectModalBackdrop');
    const btnCloseSubject = document.getElementById('btnCloseSubjectModal');
    if (subjBackdrop) subjBackdrop.addEventListener('click', closeSubjectModal);
    if (btnCloseSubject) btnCloseSubject.addEventListener('click', closeSubjectModal);
    if (subjModal) {
      subjModal.addEventListener('click', function (e) {
        if (e.target === subjModal) closeSubjectModal();
      });
    }

    // Plan sheet close
    const planModal = document.getElementById('planModal');
    const planBackdrop = document.getElementById('planModalBackdrop');
    const btnClosePlan = document.getElementById('btnClosePlanSheet');
    if (planBackdrop) planBackdrop.addEventListener('click', closePlanSheet);
    if (btnClosePlan) btnClosePlan.addEventListener('click', closePlanSheet);
    if (planModal) {
      planModal.addEventListener('click', function (e) {
        if (e.target === planModal) closePlanSheet();
      });
    }

    // Filter sheet close
    const filterModal = document.getElementById('filterModal');
    const filterBackdrop = document.getElementById('filterModalBackdrop');
    const btnCloseFilter = document.getElementById('btnCloseFilterSheet');
    if (filterBackdrop) filterBackdrop.addEventListener('click', closeFilterSheet);
    if (btnCloseFilter) btnCloseFilter.addEventListener('click', closeFilterSheet);
    if (filterModal) {
      filterModal.addEventListener('click', function (e) {
        if (e.target === filterModal) closeFilterSheet();
      });
    }

    // Touch swipe on daily timeline
    const swipeArea = document.getElementById('dailySwipeArea');
    if (swipeArea) {
      let sx = 0;
      let sy = 0;
      swipeArea.addEventListener('touchstart', function (e) {
        if (e.changedTouches && e.changedTouches[0]) {
          sx = e.changedTouches[0].screenX;
          sy = e.changedTouches[0].screenY;
        }
      }, { passive: true });
      swipeArea.addEventListener('touchend', function (e) {
        if (e.changedTouches && e.changedTouches[0]) {
          const dx = e.changedTouches[0].screenX - sx;
          const dy = e.changedTouches[0].screenY - sy;
          if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 48) {
            if (dx < 0) nextDay();
            else prevDay();
          }
        }
      }, { passive: true });
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeSubjectModal();
        closePlanSheet();
        closeFilterSheet();
        return;
      }
      if (isAnyModalOpen()) return;
      const tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (state.view === 'daily') {
        if (e.key === 'ArrowRight') nextDay();
        if (e.key === 'ArrowLeft') prevDay();
      }
      if (e.key === 't' || e.key === 'T') {
        jumpToToday();
      }
    });

    // Resume / wake-up sync
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && state.data) {
        const nowDate = getNowDate();
        const todayStr = ENGINE.getTodayDateString(nowDate);
        if (todayStr !== state.lastDateStr) {
          state.lastDateStr = todayStr;
          state.planKey = ENGINE.resolveStoredBellPlan(window.localStorage, state.data.bellPlans, nowDate);
          const todayKey = getEffectiveTodayKey(nowDate);
          if (todayKey) state.selectedDayKey = todayKey;
        }
        renderApp();
      }
    });
  }

  function tick() {
    if (!state.data || state.simMins !== null) return;

    const nowDate = getNowDate();
    const todayStr = ENGINE.getTodayDateString(nowDate);
    if (todayStr !== state.lastDateStr) {
      state.lastDateStr = todayStr;
      state.planKey = ENGINE.resolveStoredBellPlan(window.localStorage, state.data.bellPlans, nowDate);
      const todayKey = getEffectiveTodayKey(nowDate);
      if (todayKey) state.selectedDayKey = todayKey;
      renderApp();
      return;
    }

    const activeDayKey = getStateKeyDay(nowDate);
    const dayState = ENGINE.computeDayState(
      state.data.schedule,
      state.data.bellPlans,
      state.planKey,
      activeDayKey,
      nowDate,
      getSimOpts()
    );

    const nn = dayState.nowNext;
    const curName = nn && nn.currentItem ? (nn.currentItem.name || nn.currentItem.title) : '';
    const nextStateKey = activeDayKey + '|' + state.planKey + '|' + (nn ? nn.status : '') + '|' + curName;

    if (nextStateKey !== state.lastStateKey || nowDate.getSeconds() === 0) {
      renderApp();
      return;
    }

    // Fast in-place countdown text update (no DOM thrashing)
    if (nn && nn.status === 'in_progress') {
      const text = ENGINE.formatCountdown(nn.remainingSecs);
      const dEl = document.getElementById('dailyLiveCountdown');
      const wEl = document.getElementById('weeklyLiveCountdown');
      const tEl = document.getElementById('timelineActiveCountdown');
      const aEl = document.getElementById('agendaActiveCountdown');
      if (dEl) dEl.textContent = text;
      if (wEl) wEl.textContent = text;
      if (tEl) tEl.textContent = 'เหลือ ' + text;
      if (aEl) aEl.textContent = 'เหลือ ' + text;
    }
  }

  async function init() {
    initTheme();
    readQueryParams();
    renderHeaderIcons();
    bindEvents();

    state.data = await loadScheduleData();
    if (!state.data) return;

    const nowDate = getNowDate();
    state.lastDateStr = ENGINE.getTodayDateString(nowDate);
    state.planKey = ENGINE.resolveStoredBellPlan(window.localStorage, state.data.bellPlans, nowDate);

    renderApp();

    if (!state.tickHandle) {
      state.tickHandle = setInterval(tick, 1000);
    }

    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();

const assert = require('assert');
const scheduleJson = require('./data/schedule.json');
const engine = require('./js/time-engine.js');

console.log('Starting TARANG69 Time Engine & UX Edge-Case Suite...');

const { schedule, bellPlans } = scheduleJson;

// 1. Today states on a weekday (Monday Dec 7, 2026)
console.log('\n--- 1. Testing Today States (Before / Subject / Break / Free / After) ---');
const mondayMorning = new Date(2026, 11, 7, 7, 45, 0);
const beforeState = engine.computeDayState(schedule, bellPlans, 'plan1', 'จันทร์', mondayMorning);
assert.strictEqual(beforeState.dayRelation, 'today');
assert.strictEqual(beforeState.nowNext.status, 'before_school');
assert.strictEqual(beforeState.nowNext.nextItem.name, 'ชีวะ');
assert.strictEqual(beforeState.currentTimeOffsetPct, null);

// During Period 1 (08:40 = 520 mins)
const mondayP1 = new Date(2026, 11, 7, 8, 40, 0);
const p1State = engine.computeDayState(schedule, bellPlans, 'plan1', 'จันทร์', mondayP1);
assert.strictEqual(p1State.nowNext.status, 'in_progress');
assert.strictEqual(p1State.nowNext.statusLabel, 'กำลังเรียน');
assert.strictEqual(p1State.nowNext.currentItem.name, 'ชีวะ');
assert.strictEqual(p1State.nowNext.nextItem.name, 'ภาษาอังกฤษอ่าน-เขียน');
assert(p1State.currentTimeOffsetPct > 0 && p1State.currentTimeOffsetPct < 100, 'Current time offset within bounds');

// During Break 1 (10:10 = 610 mins)
const mondayBreak = new Date(2026, 11, 7, 10, 10, 0);
const breakState = engine.computeDayState(schedule, bellPlans, 'plan1', 'จันทร์', mondayBreak);
assert.strictEqual(breakState.nowNext.status, 'in_progress');
assert.strictEqual(breakState.nowNext.statusLabel, 'กำลังพัก', 'Break shows กำลังพัก instead of กำลังเรียน');

// During Friday Free Period (14:00 = 840 mins on Friday Dec 11, 2026)
const fridayFree = new Date(2026, 11, 11, 14, 0, 0);
const freeState = engine.computeDayState(schedule, bellPlans, 'plan1', 'ศุกร์', fridayFree);
assert.strictEqual(freeState.nowNext.status, 'in_progress');
assert.strictEqual(freeState.nowNext.statusLabel, 'คาบอิสระ');
assert.strictEqual(engine.formatCountdown(freeState.nowNext.remainingSecs), '2:10:00');
assert(!engine.formatCountdown(freeState.nowNext.remainingSecs).includes('นาที'));

// After school (16:30)
const mondayAfter = new Date(2026, 11, 7, 16, 30, 0);
const afterState = engine.computeDayState(schedule, bellPlans, 'plan1', 'จันทร์', mondayAfter);
assert.strictEqual(afterState.nowNext.status, 'after_school');
assert.strictEqual(afterState.completedPeriods, 8);
assert.strictEqual(afterState.progressPct, 100);
console.log('PASS: Today states verified');

// 2. Viewing a non-today weekday (Bug Fix: must NOT cross out or show live red line)
console.log('\n--- 2. Testing Non-Today Weekday States ---');
const mondayAt11 = new Date(2026, 11, 7, 11, 0, 0);
const wedFromMon = engine.computeDayState(schedule, bellPlans, 'plan1', 'พุธ', mondayAt11);
assert.strictEqual(wedFromMon.dayRelation, 'future_day');
assert.strictEqual(wedFromMon.currentTimeOffsetPct, null, 'No current-time line on future day');
assert(wedFromMon.items.every((e) => e.status === 'neutral'), 'All items neutral on non-today day');

const wedAt11 = new Date(2026, 11, 9, 11, 0, 0);
const monFromWed = engine.computeDayState(schedule, bellPlans, 'plan1', 'จันทร์', wedAt11);
assert.strictEqual(monFromWed.dayRelation, 'past_day');
assert.strictEqual(monFromWed.currentTimeOffsetPct, null, 'No current-time line on past day');
assert(monFromWed.items.every((e) => e.status === 'neutral'), 'All items neutral on past day');
console.log('PASS: Non-today weekday isolation verified');

// 3. Weekend Handling (Saturday Dec 5, 2026)
console.log('\n--- 3. Testing Weekend & Week Strip Dates ---');
const saturday = new Date(2026, 11, 5, 11, 0, 0);
const satState = engine.computeDayState(schedule, bellPlans, 'plan1', 'จันทร์', saturday);
assert.strictEqual(satState.dayRelation, 'weekend');
assert.strictEqual(satState.currentTimeOffsetPct, null);
assert(satState.items.every((e) => e.status === 'neutral'));

const satWeek = engine.getWeekDates(saturday);
assert.strictEqual(satWeek.isWeekend, true);
assert.strictEqual(satWeek.todayKey, null);
assert.strictEqual(satWeek.days[0].dateNum, 7, 'Saturday shows upcoming Monday Dec 7');
assert.strictEqual(satWeek.days[4].dateNum, 11, 'Saturday shows upcoming Friday Dec 11');
assert(satWeek.days.every((d) => d.isToday === false), 'No day flagged as today on weekend');
console.log('PASS: Weekend & Week Strip dates verified');

// 4. Countdown Formatting & Special Room Filter
console.log('\n--- 4. Testing Countdown Formatting & Filter Precision ---');
assert.strictEqual(engine.formatCountdown(845), '14:05');
assert.strictEqual(engine.formatCountdown(6600), '1:50:00');
assert.strictEqual(engine.formatCountdown(-5), '00:00');
assert.strictEqual(engine.formatDurationThai(900), '15 นาที');
assert.strictEqual(engine.formatDurationThai(4500), '1 ชม. 15 นาที');

// Special room filter must exclude ห้องเรียนปกติ and include special rooms
const monBio = schedule['จันทร์'].items[0]; // ห้องเรียนปกติ
const monCom = schedule['จันทร์'].items[3]; // ห้องคอม 6
const tueBioLab = schedule['อังคาร'].items[6]; // ห้อง Lab 327
const thuPE = schedule['พฤหัสบดี'].items[4]; // ห้องเรียนปกติ / สนาม
const thuChemLab = schedule['พฤหัสบดี'].items[6]; // ห้อง Lab 325
const friClub = schedule['ศุกร์'].items[6]; // ตามชุมนุมที่ลงทะเบียน

assert.strictEqual(engine.matchesFilter(monBio, 'special_room'), false, 'Regular room excluded');
assert.strictEqual(engine.matchesFilter(monCom, 'special_room'), true, 'Computer lab included');
assert.strictEqual(engine.matchesFilter(tueBioLab, 'special_room'), true, 'Lab 327 included');
assert.strictEqual(engine.matchesFilter(thuPE, 'special_room'), true, 'PE field included');
assert.strictEqual(engine.matchesFilter(thuChemLab, 'special_room'), true, 'Lab 325 included');
assert.strictEqual(engine.matchesFilter(friClub, 'special_room'), true, 'Club room included');

assert.strictEqual(engine.matchesFilter(monBio, 'category:bio'), true);
assert.strictEqual(engine.matchesFilter(monCom, 'category:bio'), false);
console.log('PASS: Countdown & Filter precision verified');

// 5. Boundary & App Controller Regression Checks
console.log('\n--- 5. Testing Exact Boundaries, Sim-Day Isolation & App Controller ---');
const fs = require('fs');
const path = require('path');

// Exact start of day (08:20:00) -> in_progress, offset 0
const monExactStart = new Date(2026, 11, 7, 8, 20, 0);
const startState = engine.computeDayState(schedule, bellPlans, 'plan1', 'จันทร์', monExactStart);
assert.strictEqual(startState.nowNext.status, 'in_progress');
assert.strictEqual(startState.currentTimeOffsetPct, 0);

// Exact end of day (16:10:00) -> after_school AND currentTimeOffsetPct === null
const monExactEnd = new Date(2026, 11, 7, 16, 10, 0);
const endState = engine.computeDayState(schedule, bellPlans, 'plan1', 'จันทร์', monExactEnd);
assert.strictEqual(endState.nowNext.status, 'after_school');
assert.strictEqual(endState.currentTimeOffsetPct, null, 'Red line hides at exact endMin (16:10:00)');

// Simulation with explicit simDayKey only marks that day as today
const simOpts = { simMins: 660, simDayKey: 'จันทร์' };
const simMon = engine.computeDayState(schedule, bellPlans, 'plan1', 'จันทร์', saturday, simOpts);
const simTue = engine.computeDayState(schedule, bellPlans, 'plan1', 'อังคาร', saturday, simOpts);
assert.strictEqual(simMon.dayRelation, 'today');
assert.strictEqual(simTue.dayRelation, 'future_day');
assert(simTue.items.every((e) => e.status === 'neutral'));

// App controller regression assertions
const appJs = fs.readFileSync(path.join(__dirname, 'js', 'app.js'), 'utf8');
assert(appJs.includes('id="agendaActiveCountdown"'), 'Mobile weekly agenda active row has countdown id');
assert(appJs.includes("if (aEl) aEl.textContent = 'เหลือ ' + text;"), 'tick() updates mobile weekly agenda countdown');
assert(appJs.includes('function getStateKeyDay('), 'renderApp() and tick() share getStateKeyDay()');
assert(appJs.includes("'คาบแรก' + dayName"), 'Weekend Now & Next uses selected day name');
assert(appJs.includes('if (state.simMins !== null && !state.simDayKey)'), 'Defaults simDayKey when ?sim is given without &day');
console.log('PASS: Boundary, sim-day isolation & app controller checks verified');

console.log('\nALL TIME ENGINE & UX EDGE-CASE TESTS PASSED!');

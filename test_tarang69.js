const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('Starting TARANG69 Verification Suite...');

const projectDir = __dirname;
const indexPath = path.join(projectDir, 'index.html');
const html69Path = path.join(projectDir, '6_9.html');
const cssPath = path.join(projectDir, 'css', 'styles.css');
const dataPath = path.join(projectDir, 'data', 'schedule.json');
const fallbackPath = path.join(projectDir, 'js', 'schedule-fallback.js');
const iconsPath = path.join(projectDir, 'js', 'icons.js');
const enginePath = path.join(projectDir, 'js', 'time-engine.js');
const appPath = path.join(projectDir, 'js', 'app.js');
const manifestPath = path.join(projectDir, 'manifest.json');
const swPath = path.join(projectDir, 'sw.js');

// 1. Verify Files & Single-Source Data Parity
console.log('\n--- 1. Testing Modular Files & Data Parity ---');
[indexPath, html69Path, cssPath, dataPath, fallbackPath, iconsPath, enginePath, appPath, manifestPath, swPath].forEach((p) => {
  assert(fs.existsSync(p), `Missing required file: ${path.relative(projectDir, p)}`);
});

const indexContent = fs.readFileSync(indexPath, 'utf8');
const html69Content = fs.readFileSync(html69Path, 'utf8');
assert.strictEqual(indexContent, html69Content, 'index.html and 6_9.html must be identical');

const scheduleJson = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const fallbackData = require(fallbackPath);
assert.deepStrictEqual(scheduleJson, fallbackData, 'data/schedule.json and js/schedule-fallback.js must deep-equal');
console.log('PASS: Files exist, HTML shells synced, schedule JSON matches fallback');

// 2. Verify Manifest & Service Worker
console.log('\n--- 2. Testing Manifest & Service Worker ---');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
assert.strictEqual(manifest.name, 'TARANG69 - ตารางเรียน ม.6/9');
assert.strictEqual(manifest.short_name, 'TARANG69');
assert.strictEqual(manifest.display, 'standalone');
assert.strictEqual(manifest.orientation, 'any');
assert.strictEqual(manifest.theme_color, '#ffffff');
assert(manifest.icons && manifest.icons.length >= 3, 'manifest has icons');

const swContent = fs.readFileSync(swPath, 'utf8');
assert(swContent.includes('tarang69-v7'), 'sw.js uses updated cache version');
[
  './css/styles.css',
  './js/icons.js',
  './js/time-engine.js',
  './js/app.js',
  './data/schedule.json',
  './index.html',
  './6_9.html',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
].forEach((asset) => {
  assert(swContent.includes(asset), `sw.js caches ${asset}`);
  const diskPath = path.join(projectDir, asset.replace(/^\.\//, ''));
  assert(fs.existsSync(diskPath), `Missing cached asset on disk: ${asset}`);
});
console.log('PASS: Manifest and Service Worker verified');

// 3. Verify Apple HIG & Anti-AI Slop Constraints
console.log('\n--- 3. Testing Apple HIG & Anti-AI Slop Rules ---');
const cssContent = fs.readFileSync(cssPath, 'utf8');
const appContent = fs.readFileSync(appPath, 'utf8');
const iconsModule = require(iconsPath);

assert(!indexContent.includes('cdn.tailwindcss.com'), 'No Tailwind Play CDN');
assert(!indexContent.includes('linear-gradient'), 'No inline linear-gradients in HTML');
assert(!cssContent.includes('linear-gradient'), 'No linear-gradients in CSS');
assert(!cssContent.includes('animate-ping'), 'No animate-ping in CSS');
assert(cssContent.includes('tabular-nums'), 'CSS enforces tabular-nums');
assert(cssContent.includes('#ff3b30'), 'CSS includes Apple red #ff3b30');
assert(cssContent.includes('#1c1c1e'), 'CSS includes Apple dark surface #1c1c1e');
assert(cssContent.includes('@media print'), 'CSS includes print styles');

// Check zero emoji characters in HTML, CSS, JS modules, and JSON
const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
assert(!emojiRegex.test(indexContent), 'HTML contains zero emojis');
assert(!emojiRegex.test(cssContent), 'CSS contains zero emojis');
assert(!emojiRegex.test(appContent), 'app.js contains zero emojis');
assert(!emojiRegex.test(fs.readFileSync(dataPath, 'utf8')), 'schedule.json contains zero emojis');

// Verify thin-stroke SVG icon registry
assert(typeof iconsModule.icon === 'function', 'icons.js exports icon()');
const sampleSvg = iconsModule.icon('bell', 16);
assert(sampleSvg.includes('stroke-width="1.75"'), 'Icons use uniform 1.75px stroke');
console.log('PASS: Apple HIG & Anti-AI Slop checks passed');

// 4. Verify Bell Plans & LocalStorage Auto-Reset
console.log('\n--- 4. Testing Bell Plans & LocalStorage Auto-Reset ---');
const engine = require(enginePath);
const { bellPlans } = scheduleJson;

assert(bellPlans.plan1 && bellPlans.plan2 && bellPlans.plan3 && bellPlans.plan4, 'All 4 bell plans exist');
assert.strictEqual(bellPlans.plan1.periods['1'].start, 500);
assert.strictEqual(bellPlans.plan1.periods['8'].end, 970);
assert.strictEqual(bellPlans.plan2.periods['1'].start, 480);
assert.strictEqual(bellPlans.plan2.periods['8'].end, 910);
assert.strictEqual(bellPlans.plan3.periods['1'].start, 525);
assert.strictEqual(bellPlans.plan3.periods['8'].end, 960);
assert.strictEqual(bellPlans.plan4.periods.lunch.start, 680);
assert.strictEqual(bellPlans.plan4.periods.lunch.end, 790);

// Plan 4 lunch title propagation bug fix
const lunchItem = scheduleJson.schedule['จันทร์'].items.find((i) => i.type === 'break' && i.breakKey === 'lunch');
const lunchPlan1 = engine.getPeriodTimeRange(lunchItem, bellPlans, 'plan1');
const lunchPlan4 = engine.getPeriodTimeRange(lunchItem, bellPlans, 'plan4');
assert.strictEqual(lunchPlan1.title, 'พักกลางวัน 50 นาที');
assert.strictEqual(lunchPlan4.title, 'พักเที่ยง / กิจกรรม (1 ชม. 50 น.)');

// Daily auto-reset using local date (not UTC)
const mockStorage = {
  store: {},
  getItem(k) { return Object.prototype.hasOwnProperty.call(this.store, k) ? this.store[k] : null; },
  setItem(k, v) { this.store[k] = String(v); }
};
const localDate = new Date(2026, 11, 7, 0, 30, 0); // Dec 7 2026, 00:30 local
const localStr = engine.getTodayDateString(localDate);
assert.strictEqual(localStr, '2026-12-07', 'Local date string avoids UTC shift');

mockStorage.setItem('tarang69_plan_date', localStr);
mockStorage.setItem('tarang69_plan_key', 'plan3');
assert.strictEqual(engine.resolveStoredBellPlan(mockStorage, bellPlans, localDate), 'plan3', 'Restores plan3 on same day');

mockStorage.setItem('tarang69_plan_date', '2026-12-06');
assert.strictEqual(engine.resolveStoredBellPlan(mockStorage, bellPlans, localDate), 'plan1', 'Auto-resets to plan1 on new day');
assert.strictEqual(mockStorage.getItem('tarang69_plan_key'), 'plan1');
console.log('PASS: Bell plans & daily auto-reset verified');

console.log('\nALL TARANG69 CORE TESTS PASSED!');

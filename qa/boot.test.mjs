/* v226 boot: link opens world not page; page always has Enter World. */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const ui = readFileSync(new URL('../js/ui.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/world.css', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert(ui.includes('id="pgenter"') && ui.includes('Enter World'), 'page has Enter World button');
assert(ui.indexOf('pgenter') < ui.indexOf('pgback'), 'Enter World before back link');
assert(/api\.fail = .*api\.page\(true, false\)/.test(ui), 'fail opens page (with Enter World)');
assert(ui.includes("en.onclick = () => api.enterWorld()"), 'Enter World wired even on fallback page');
assert(ui.includes("q.set('autostart', '1')") && ui.includes("q.set('ceo', '')"), 'enter reloads autostart, CEO default');
assert(main.includes('window.__mcEnter'), 'booted world: Enter starts directly');
assert(main.includes("q.set('q', 'low')") && main.includes('mc-boot-retry'), 'boot crash retries once low tier into world');
assert(main.includes("throw new Error('WebGL2 unavailable')"), 'no-WebGL2 also retries before page');
assert(css.includes('.pg-enter') && css.includes('min-height:64px'), 'big tap target phone+desktop');
assert(idx.includes('MC.V = 226') && idx.includes("MC.PIN = '226enter1'"), 'v226 pin');
console.log('boot ok');

// The chat header shows a language pill. Its rows are the languages the chat is written in. Each one is a page the server
// serves, so the pill must list exactly the languages the server knows, with the same paths.
import { readFileSync } from 'node:fs';
import { expect, test } from 'bun:test';

const app = readFileSync(new URL('../web/src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../web/src/app.css', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/app-page.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');

const block = app.slice(app.indexOf('const LANG_PAGES = ['), app.indexOf('];', app.indexOf('const LANG_PAGES = [')) + 2);
const menu = [...block.matchAll(/\['([a-z]{2})', '[^']+', '(\/[a-z]{0,2}\/?)'\]/g)].map((m) => [m[1], m[2]]);
const pill = app.slice(app.indexOf('function LangPill()'), app.indexOf('function HeaderEnd('));

test('the pill lists English plus every language the server serves', () => {
  const served = page.match(/const LANGS = \[([^\]]+)\]/)[1].match(/'([a-z]{2})'/g).map((s) => s.replace(/'/g, ''));
  expect(menu.map(([c]) => c)).toEqual(['en', ...served.filter((c) => c !== 'en')]);
  expect(menu[0][0]).toBe('en');
});

test('each row points at the page for its language', () => {
  for (const [code, path] of menu) {
    if (code === 'en') expect(path).toBe('/');
    else expect(path).toBe(`/${code}/`);
  }
});

test('the server routes every non-English row path', () => {
  for (const [code, path] of menu) {
    if (code !== 'en') expect(index).toContain(`'/${code}'`);
    expect(path.endsWith('/') || path === '/').toBe(true);
  }
});

test('the pill is a details/summary with an accessible name and rows carry hreflang and lang', () => {
  expect(pill).toContain('<details');
  expect(pill).toContain('<summary aria-label="Language">');
  expect(pill).toContain('hrefLang={code}');
  expect(pill).toContain('lang={code}');
});

test('the current language is marked with aria-current and a check, and still links', () => {
  expect(pill).toContain("aria-current={current ? 'true' : undefined}");
  expect(pill).toContain('✓');
  expect(pill).not.toContain('isDisabled');
});

test('a choice is remembered in chat_lang, which the page scripts read', () => {
  expect(pill).toContain("localStorage.setItem('chat_lang', code)");
});

test('Escape and a click or focus outside close the pill', () => {
  expect(pill).toContain("e.key !== 'Escape'");
  expect(pill).toContain("addEventListener('pointerdown', outside)");
  expect(pill).toContain("addEventListener('focusin', outside)");
});

test('the pill never redirects by browser language', () => {
  expect(pill).not.toMatch(/navigator\.|Accept-Language|accept-language|location\.(href|replace|assign)\s*=/);
});

test('the pill sits in the header at every width: desktop and the phone bar beside More', () => {
  const head = app.slice(app.indexOf('function HeaderEnd('), app.indexOf('export default function App('));
  expect(head.match(/<LangPill \/>/g).length).toBe(2);
  expect(head).not.toContain('langItems');
  expect(app).not.toContain("'Language: '");
});

test('the pill never wraps and keeps its size in the header', () => {
  expect(css).toMatch(/\.chat-lang>summary\{[^}]*white-space:nowrap/);
  expect(css).toMatch(/\.chat-lang\{[^}]*flex:none/);
});

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const app = await readFile(new URL('../src/App.jsx', import.meta.url), 'utf8');
const sidebar = await readFile(new URL('../src/components/MorphSidebar.jsx', import.meta.url), 'utf8');
const css = await readFile(new URL('../src/styles/redesign.css', import.meta.url), 'utf8');
const members = await readFile(new URL('../src/components/MembersPanel.jsx', import.meta.url), 'utf8');
const modal = await readFile(new URL('../src/components/CreateCommunityModal.jsx', import.meta.url), 'utf8');

test('reference tokens and typography are ported exactly', () => {
  for (const token of ['--bg-darkest: #060a13', '--bg-dark: #0b1120', '--bg-medium: #111b2e', '--bg-card: #152038', '--accent-blue: #3b82f6', '--accent-purple: #8b5cf6', '--text-primary: #f1f5f9']) {
    assert.ok(css.includes(token), `missing token ${token}`);
  }
  assert.ok(css.includes("font-family: 'Inter'"));
  assert.ok(css.includes("font-family: 'JetBrains Mono'"));
});

test('desktop layout has icon rail, main sidebar, channel sidebar and full content', () => {
  assert.ok(app.includes("import './styles/redesign.css'"));
  assert.ok(app.includes('ref-app-container'));
  assert.ok(app.includes('ref-main-content'));
  assert.ok(sidebar.includes('ref-icon-rail'));
  assert.ok(sidebar.includes('ref-main-sidebar'));
  assert.ok(sidebar.includes('ref-channel-sidebar'));
  assert.ok(!sidebar.includes('lg-shell'));
});

test('creation actions remain below add friend with shared modal styling', () => {
  const addIndex = sidebar.indexOf('label="Adicionar amigo"');
  const groupIndex = sidebar.indexOf('label="Novo grupo"');
  const serverIndex = sidebar.indexOf('label="Novo servidor"');
  assert.ok(addIndex >= 0 && groupIndex > addIndex && serverIndex > groupIndex);
  assert.ok(modal.includes('ref-modal'));
  assert.ok(modal.includes('ref-form-control'));
});

test('messages, composer and member panel follow the reference structure', () => {
  assert.ok(app.includes('ref-message'));
  assert.ok(app.includes('ref-chat-area'));
  assert.ok(app.includes('ref-composer'));
  assert.ok(app.includes('<MembersPanel'));
  assert.ok(members.includes('ref-members-panel'));
  assert.ok(members.includes('ref-member-item'));
  assert.ok(members.includes('ref-tab'));
});

test('touch scrolling and responsive reference breakpoints remain available', () => {
  assert.ok(css.includes('touch-action: pan-y'));
  assert.ok(css.includes('@media (max-width: 1200px)'));
  assert.ok(css.includes('@media (max-width: 900px)'));
  assert.ok(css.includes('@media (max-width: 700px)'));
});

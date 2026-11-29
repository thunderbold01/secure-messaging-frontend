import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const api = await readFile(new URL('../src/services/api.js', import.meta.url), 'utf8');
const app = await readFile(new URL('../src/App.jsx', import.meta.url), 'utf8');
const sidebar = await readFile(new URL('../src/components/MorphSidebar.jsx', import.meta.url), 'utf8');
const groupSettings = await readFile(new URL('../src/components/GroupSettings.jsx', import.meta.url), 'utf8');
const languages = await readFile(new URL('../src/utils/languages.js', import.meta.url), 'utf8');
const modal = await readFile(new URL('../src/components/CreateCommunityModal.jsx', import.meta.url), 'utf8');
const css = await readFile(new URL('../src/styles/redesign.css', import.meta.url), 'utf8');

test('group API exposes invitations, roles, polls, events, documents, calls and moderation', () => {
  for (const method of [
    'updateGroupSettings', 'createGroupRole', 'createGroupInvite', 'revokeGroupInvite', 'joinGroupInvite',
    'updateGroupMessage', 'deleteGroupMessage', 'reactGroupMessage', 'groupPins', 'groupPolls',
    'createGroupPoll', 'voteGroupPoll', 'closeGroupPoll', 'groupEvents', 'createGroupEvent',
    'registerGroupEvent', 'groupDocuments', 'uploadGroupDocument', 'downloadGroupDocument',
    'groupCalls', 'startGroupCall', 'endGroupCall', 'groupModeration', 'muteGroupMember', 'banGroupMember',
  ]) {
    assert.match(api, new RegExp(`\\b${method}\\s*:`), `missing API wrapper ${method}`);
  }
});

test('group settings covers all requested management areas', () => {
  for (const label of ['Configuracoes', 'Membros', 'Cargos', 'Convites', 'Fixadas', 'Enquetes', 'Eventos', 'Documentos', 'Moderacao', 'Chamadas']) {
    assert.ok(groupSettings.includes(label), `missing group settings tab ${label}`);
  }
  for (const kind of ['normal', 'announcement', 'private', 'temporary']) {
    assert.ok(groupSettings.includes(`value="${kind}"`), `missing group kind ${kind}`);
  }
});

test('creation actions share one modal and sit immediately below add friend', () => {
  assert.ok(sidebar.includes('CreateCommunityModal'));
  const addIndex = sidebar.indexOf('label="Adicionar amigo"');
  const groupIndex = sidebar.indexOf('label="Novo grupo"');
  const serverIndex = sidebar.indexOf('label="Novo servidor"');
  assert.ok(addIndex >= 0 && groupIndex > addIndex && serverIndex > groupIndex);
  assert.ok(modal.includes('role="dialog"'));
  assert.ok(modal.includes('createPortal'), 'modal must escape the sidebar containing block');
  assert.ok(modal.includes('LANGUAGE_OPTIONS'));
  assert.ok(modal.includes('REGION_OPTIONS'));
  assert.ok(modal.includes("value=\"pt\""));
  assert.ok(modal.includes("value=\"MZ\""));
  assert.match(app, /onGroupUpdate=\{setActiveGroup\}/);
});

test('language list is comprehensive and defaults to Portuguese Mozambique', () => {
  for (const code of ['pt', 'en', 'es', 'fr', 'de', 'ar', 'zh', 'hi', 'ru', 'ja', 'sw']) {
    assert.match(languages, new RegExp(`\\b${code}:`), `missing language ${code}`);
  }
  assert.ok(languages.includes("DEFAULT_LANGUAGE = 'pt'"));
  assert.ok(languages.includes("DEFAULT_REGION = 'MZ'"));
});

test('sidebar drops neon cyan and uses layered 3D glass', () => {
  for (const neon of ['#7dd3fc', '#38bdf8', '#0ea5e9']) {
    assert.ok(!sidebar.includes(neon), `neon color remains: ${neon}`);
  }
  assert.ok(css.includes('backdrop-filter: blur'));
  assert.ok(css.includes('box-shadow: var(--shadow-xl)'));
  assert.ok(css.includes('linear-gradient'));
  assert.ok(css.includes('touch-action: pan-y'));
  assert.ok(app.includes('ref-main-content'));
});

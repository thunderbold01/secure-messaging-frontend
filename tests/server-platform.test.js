import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const api = await readFile(new URL('../src/services/api.js', import.meta.url), 'utf8');
const app = await readFile(new URL('../src/App.jsx', import.meta.url), 'utf8');
const settings = await readFile(new URL('../src/components/ServerSettings.jsx', import.meta.url), 'utf8');

test('server API exposes community management routes', () => {
  for (const method of [
    'updateServerSettings', 'createServerCategory', 'createServerRole', 'createServerInvite',
    'revokeServerInvite', 'serverJoinRequests', 'approveServerJoinRequest', 'banServerMember',
    'unbanServerMember', 'muteServerMember', 'unmuteServerMember', 'serverAudit', 'updateChannel',
    'deleteChannel', 'updateChannelMessage', 'deleteChannelMessage', 'reactChannelMessage', 'channelForum',
  ]) {
    assert.match(api, new RegExp(`\\b${method}\\s*:`), `missing API wrapper ${method}`);
  }
});

test('server settings covers configuration, categories, roles, invites and moderation', () => {
  for (const label of ['Configuracoes', 'Categorias', 'Cargos', 'Convites', 'Moderacao', 'Auditoria']) {
    assert.ok(settings.includes(label), `missing settings tab ${label}`);
  }
  for (const kind of ['text', 'voice', 'video', 'announcement', 'forum', 'private', 'temporary']) {
    assert.ok(settings.includes(`['${kind}',`), `missing channel kind ${kind}`);
  }
});

test('app keeps channel categories and refreshes server management data', () => {
  assert.match(app, /setChannelCategories\(response\.data\.categories \|\| \[\]\)/);
  assert.match(app, /onServerUpdate=\{setActiveServer\}/);
  assert.match(app, /onChannelsUpdate=\{loadChannels\}/);
});

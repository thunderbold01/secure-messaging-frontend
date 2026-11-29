import React, { useEffect, useMemo, useState } from 'react';
import { ecosystemService } from '../services/api';
import { LANGUAGE_OPTIONS, REGION_OPTIONS } from '../utils/languages';

function Icon({ name, size = 18 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' };
  if (name === 'settings') return <svg {...common}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>;
  return <svg {...common}><path d="M18 6 6 18M6 6l12 12"/></svg>;
}

const PERMISSIONS = [
  ['send_messages', 'Enviar mensagens'], ['send_attachments', 'Enviar ficheiros'],
  ['delete_messages', 'Apagar mensagens'], ['edit_messages', 'Editar mensagens'],
  ['pin_messages', 'Fixar mensagens'], ['create_invites', 'Criar convites'],
  ['manage_channels', 'Gerir canais'], ['manage_members', 'Gerir membros'],
  ['manage_roles', 'Gerir cargos'], ['moderate', 'Moderar'], ['view_private', 'Ver canais privados'],
];
const CHANNEL_KINDS = [
  ['text', 'Chat de texto'], ['voice', 'Canal de voz'], ['video', 'Video conferencia'],
  ['announcement', 'Anuncios'], ['forum', 'Forum'], ['private', 'Chat privado'], ['temporary', 'Temporario'],
];
const inputStyle = { width: '100%', padding: '9px 10px', borderRadius: 9, border: '1px solid rgba(226,232,240,.14)', font: 'inherit', fontSize: 12, background: 'linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.035))', color: '#f8fafc' };
const buttonStyle = { border: 0, borderRadius: 8, padding: '8px 10px', background: '#08090b', color: '#fff', font: 'inherit', fontSize: 11, fontWeight: 650, cursor: 'pointer' };
const quietButton = { border: 0, background: 'transparent', color: '#f8fafc', font: 'inherit', fontSize: 10, cursor: 'pointer' };

export default function ServerSettings({ server, friends, onCreateChannel, onAddMember, onRemoveMember, onUpdateRole, onLeave, onServerUpdate, onChannelsUpdate }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('channels');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState({});
  const [channelForm, setChannelForm] = useState({ name: '', kind: 'text', category_id: '', description: '', is_private: false, slow_mode_seconds: 0, attachments_allowed: true });
  const [channelItems, setChannelItems] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [categoryName, setCategoryName] = useState('');
  const [roleName, setRoleName] = useState('');
  const [rolePermissions, setRolePermissions] = useState(['send_messages']);
  const [inviteForm, setInviteForm] = useState({ max_uses: 0, expires_at: '' });
  const [requests, setRequests] = useState([]);
  const [auditEntries, setAuditEntries] = useState([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [muteMinutes, setMuteMinutes] = useState(10);
  const members = server.members || [];
  const roles = server.roles || [];
  const categories = server.categories || [];
  const adminCount = members.filter(member => member.role === 'owner' || member.role === 'admin').length;
  const available = friends.filter(friend => !members.some(member => member.id === friend.id));
  const filteredMembers = useMemo(() => members.filter(member => member.username.toLowerCase().includes(memberSearch.toLowerCase())), [members, memberSearch]);

  useEffect(() => {
    if (!open) return;
    setSettings({
      name: server.name || '', description: server.description || '', category: server.category || '',
      is_public: server.is_public !== false, entry_mode: server.entry_mode || 'free', language: server.language || 'pt',
      region: server.region || 'MZ', rules: server.rules || '', member_limit: server.member_limit || 0,
      icon_base64: server.icon_base64 || '', banner_base64: server.banner_base64 || '',
    });
    setError('');
    ecosystemService.channels(server.id).then(response => setChannelItems(response.data.channels || [])).catch(() => {});
  }, [open, server.id]);

  useEffect(() => {
    if (!open || !server.can_manage) return;
    if (tab === 'invites') ecosystemService.serverJoinRequests(server.id).then(response => setRequests(response.data.requests || [])).catch(() => {});
    if (tab === 'audit') ecosystemService.serverAudit(server.id).then(response => setAuditEntries(response.data.entries || [])).catch(() => {});
  }, [open, tab, server.id, server.can_manage]);

  const run = async (action) => {
    setBusy(true); setError('');
    try {
      return await action();
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Nao foi possivel concluir a accao.');
      return null;
    } finally { setBusy(false); }
  };
  const refreshServer = async () => {
    const response = await ecosystemService.serverDetail(server.id);
    onServerUpdate?.(response.data);
    return response.data;
  };
  const refreshChannels = async () => {
    const response = await ecosystemService.channels(server.id);
    setChannelItems(response.data.channels || []);
    onChannelsUpdate?.(server.id);
  };
  const submitSettings = async (event) => {
    event.preventDefault();
    const response = await run(() => ecosystemService.updateServerSettings(server.id, settings));
    if (response) { onServerUpdate?.(response.data); setError(''); }
  };
  const submitChannel = async (event) => {
    event.preventDefault();
    const created = await onCreateChannel({ ...channelForm, category_id: channelForm.category_id || null });
    if (created) { setChannelForm({ name: '', kind: 'text', category_id: '', description: '', is_private: false, slow_mode_seconds: 0, attachments_allowed: true }); await refreshChannels(); }
  };
  const addCategory = async (event) => {
    event.preventDefault();
    const response = await run(() => ecosystemService.createServerCategory(server.id, { name: categoryName }));
    if (response) { setCategoryName(''); await refreshServer(); }
  };
  const addRole = async (event) => {
    event.preventDefault();
    const response = await run(() => ecosystemService.createServerRole(server.id, { name: roleName, permissions: rolePermissions }));
    if (response) { setRoleName(''); setRolePermissions(['send_messages']); await refreshServer(); }
  };
  const createInvite = async (event) => {
    event.preventDefault();
    const response = await run(() => ecosystemService.createServerInvite(server.id, inviteForm));
    if (response) { setInviteForm({ max_uses: 0, expires_at: '' }); await refreshServer(); }
  };
  const updateSelectedChannel = async (event) => {
    event.preventDefault();
    const response = await run(() => ecosystemService.updateChannel(selectedChannel.id, selectedChannel));
    if (response) { setSelectedChannel(null); await refreshChannels(); }
  };
  const fileBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const tabButton = (id, label) => <button type="button" key={id} onClick={() => setTab(id)} style={{ flex: 1, padding: 8, borderRadius: 9, border: 0, background: tab === id ? '#08090b' : 'rgba(226,232,240,.06)', color: tab === id ? '#fff' : '#08090b', font: 'inherit', fontSize: 10, fontWeight: 650, cursor: 'pointer' }}>{label}</button>;
  const memberActions = (member) => <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
    {server.can_manage && member.role !== 'owner' && <>
      <select aria-label={`Cargo de ${member.username}`} value={member.role} disabled={busy} onChange={event => onUpdateRole(member.id, event.target.value, { custom_role_id: member.custom_role_id })} style={{ ...inputStyle, width: 92, padding: '5px 6px', fontSize: 10 }}>
        <option value="member">Membro</option><option value="admin">Admin</option>
      </select>
      <select aria-label={`Cargo personalizado de ${member.username}`} value={member.custom_role_id || ''} disabled={busy} onChange={event => onUpdateRole(member.id, member.role, { custom_role_id: event.target.value || null })} style={{ ...inputStyle, width: 110, padding: '5px 6px', fontSize: 10 }}>
        <option value="">Sem cargo</option>{roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
      </select>
      <button type="button" disabled={busy || (member.role !== 'admin' && adminCount >= 5)} onClick={() => onUpdateRole(member.id, member.role === 'admin' ? 'member' : 'admin', { custom_role_id: member.custom_role_id })} style={quietButton}>{member.role === 'admin' ? 'Rebaixar' : 'Promover'}</button>
      <button type="button" disabled={busy} onClick={() => onRemoveMember(member.id)} style={{ ...quietButton, color: '#b91c1c' }}>Remover</button>
    </>}
  </div>;

  return (
    <div style={{ position: 'relative' }}>
      <button type="button" onClick={() => setOpen(value => !value)} aria-label="Configuracoes do servidor" title="Configuracoes do servidor" style={{ width: 32, height: 32, borderRadius: '50%', background: 'transparent', border: 'none', cursor: 'pointer', color: '#f8fafc', display: 'grid', placeItems: 'center' }}><Icon name="settings"/></button>
      {open && <div className="glass-panel" style={{ position: 'absolute', top: 40, right: 0, width: 440, maxWidth: 'calc(100vw - 32px)', maxHeight: 'min(620px, calc(100dvh - 90px))', overflowY: 'auto', background: 'linear-gradient(145deg,rgba(19,38,64,.98),rgba(7,20,38,.98))', borderRadius: 16, boxShadow: '0 24px 70px rgba(226,232,240,.24)', border: '1px solid rgba(255,255,255,.18)', padding: 16, zIndex: 120, color: '#f8fafc' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}><strong style={{ flex: 1, fontSize: 13 }}>#{server.public_id} {server.name}</strong><button type="button" onClick={() => setOpen(false)} aria-label="Fechar configuracoes" style={{ border: 0, background: 'transparent', cursor: 'pointer', color: 'rgba(226,232,240,.5)' }}><Icon name="close" size={16}/></button></div>
        <div style={{ display: 'flex', gap: 5, marginBottom: 12, flexWrap: 'wrap' }}>
          {server.can_manage && <>{tabButton('channels', 'Canais')}{tabButton('settings', 'Configuracoes')}{tabButton('categories', 'Categorias')}{tabButton('roles', 'Cargos')}{tabButton('invites', 'Convites')}{tabButton('moderation', 'Moderacao')}{tabButton('audit', 'Auditoria')}</>}
          {tabButton('members', 'Membros')}
        </div>
        {error && <div role="alert" style={{ padding: 9, marginBottom: 10, borderRadius: 8, background: 'rgba(237,66,69,.08)', color: '#b91c1c', fontSize: 11 }}>{error}</div>}

        {tab === 'settings' && server.can_manage && <form onSubmit={submitSettings} style={{ display: 'grid', gap: 10 }}>
          <strong style={{ fontSize: 12 }}>Configuracao do servidor</strong>
          <label style={{ fontSize: 11 }}>Nome<input style={inputStyle} value={settings.name || ''} onChange={event => setSettings({ ...settings, name: event.target.value })} required/></label>
          <label style={{ fontSize: 11 }}>Descricao<textarea style={{ ...inputStyle, minHeight: 70 }} value={settings.description || ''} onChange={event => setSettings({ ...settings, description: event.target.value })}/></label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label style={{ fontSize: 11 }}>Categoria<input style={inputStyle} value={settings.category || ''} onChange={event => setSettings({ ...settings, category: event.target.value })} placeholder="Educacao, Tecnologia..."/></label>
            <label style={{ fontSize: 11 }}>Idioma<select style={inputStyle} value={settings.language || 'pt'} onChange={event => setSettings({ ...settings, language: event.target.value })}>{LANGUAGE_OPTIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
            <label style={{ fontSize: 11 }}>Regiao<select style={inputStyle} value={settings.region || 'MZ'} onChange={event => setSettings({ ...settings, region: event.target.value })}>{REGION_OPTIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
            <label style={{ fontSize: 11 }}>Limite de membros<input type="number" min="0" style={inputStyle} value={settings.member_limit || 0} onChange={event => setSettings({ ...settings, member_limit: event.target.value })}/></label>
          </div>
          <label style={{ fontSize: 11 }}>Visibilidade<select style={inputStyle} value={settings.is_public ? 'public' : 'private'} onChange={event => setSettings({ ...settings, is_public: event.target.value === 'public' })}><option value="public">Publico</option><option value="private">Privado</option></select></label>
          <label style={{ fontSize: 11 }}>Entrada<select style={inputStyle} value={settings.entry_mode || 'free'} onChange={event => setSettings({ ...settings, entry_mode: event.target.value })}><option value="free">Livre</option><option value="invite">Convite</option><option value="approval">Aprovacao do administrador</option></select></label>
          <label style={{ fontSize: 11 }}>Regras<textarea style={{ ...inputStyle, minHeight: 80 }} value={settings.rules || ''} onChange={event => setSettings({ ...settings, rules: event.target.value })}/></label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label style={{ fontSize: 11 }}>Logotipo<input type="file" accept="image/*" onChange={async event => { const file = event.target.files[0]; if (file) setSettings({ ...settings, icon_base64: await fileBase64(file) }); }}/></label>
            <label style={{ fontSize: 11 }}>Banner<input type="file" accept="image/*" onChange={async event => { const file = event.target.files[0]; if (file) setSettings({ ...settings, banner_base64: await fileBase64(file) }); }}/></label>
          </div>
          <button type="submit" disabled={busy} style={buttonStyle}>Guardar configuracoes</button>
        </form>}

        {tab === 'channels' && server.can_manage && <>
          <form onSubmit={submitChannel} style={{ display: 'grid', gap: 9, paddingBottom: 14, borderBottom: '1px solid rgba(226,232,240,.08)' }}>
            <strong style={{ fontSize: 12 }}>Novo canal</strong>
            <input style={inputStyle} value={channelForm.name} onChange={event => setChannelForm({ ...channelForm, name: event.target.value })} placeholder="Nome do canal" required/>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <select style={inputStyle} value={channelForm.kind} onChange={event => setChannelForm({ ...channelForm, kind: event.target.value, is_private: event.target.value === 'private' })}>{CHANNEL_KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
              <select style={inputStyle} value={channelForm.category_id} onChange={event => setChannelForm({ ...channelForm, category_id: event.target.value })}><option value="">Sem categoria</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
            </div>
            <input style={inputStyle} value={channelForm.description} onChange={event => setChannelForm({ ...channelForm, description: event.target.value })} placeholder="Descricao / finalidade"/>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={{ fontSize: 11 }}>Modo lento (s)<input type="number" min="0" style={inputStyle} value={channelForm.slow_mode_seconds} onChange={event => setChannelForm({ ...channelForm, slow_mode_seconds: event.target.value })}/></label>
              <label style={{ fontSize: 11 }}><input type="checkbox" checked={channelForm.is_private} onChange={event => setChannelForm({ ...channelForm, is_private: event.target.checked })}/> Privado</label>
              <label style={{ fontSize: 11 }}><input type="checkbox" checked={channelForm.attachments_allowed} onChange={event => setChannelForm({ ...channelForm, attachments_allowed: event.target.checked })}/> Anexos permitidos</label>
            </div>
            <button type="submit" disabled={busy} style={buttonStyle}>Criar canal</button>
          </form>
          <strong style={{ fontSize: 12, display: 'block', margin: '12px 0 6px' }}>Canais existentes</strong>
          {channelItems.map(channel => <div key={channel.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 2px', borderBottom: '1px solid rgba(226,232,240,.06)', fontSize: 11 }}>
            <span style={{ flex: 1 }}>{channel.name} <small style={{ color: 'rgba(226,232,240,.45)' }}>{CHANNEL_KINDS.find(([value]) => value === channel.kind)?.[1] || channel.kind}</small></span>
            {channel.is_private && <select aria-label={`Acesso a ${channel.name}`} defaultValue="" onChange={async event => { const userId = event.target.value; if (!userId) return; await run(() => ecosystemService.channelAccess(channel.id, { user_id: userId })); event.target.value = ''; }} style={{ ...inputStyle, width: 120, padding: '4px', fontSize: 9 }}><option value="">Conceder acesso</option>{members.filter(member => member.role !== 'owner').map(member => <option key={member.id} value={member.id}>{member.username}</option>)}</select>}
            <button type="button" style={quietButton} onClick={() => setSelectedChannel({ ...channel })}>Editar</button>
            {channel.name !== 'geral' && <button type="button" disabled={busy} style={{ ...quietButton, color: '#b91c1c' }} onClick={async () => { const response = await run(() => ecosystemService.deleteChannel(channel.id)); if (response) await refreshChannels(); }}>Apagar</button>}
          </div>)}
          {selectedChannel && <form onSubmit={updateSelectedChannel} style={{ display: 'grid', gap: 8, marginTop: 12, padding: 12, borderRadius: 10, background: 'rgba(226,232,240,.04)' }}>
            <strong style={{ fontSize: 12 }}>Editar {selectedChannel.name}</strong>
            <input style={inputStyle} value={selectedChannel.name} onChange={event => setSelectedChannel({ ...selectedChannel, name: event.target.value })}/>
            <textarea style={inputStyle} value={selectedChannel.description || ''} onChange={event => setSelectedChannel({ ...selectedChannel, description: event.target.value })} placeholder="Descricao"/>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={{ fontSize: 10 }}>Modo lento<input type="number" min="0" style={inputStyle} value={selectedChannel.slow_mode_seconds || 0} onChange={event => setSelectedChannel({ ...selectedChannel, slow_mode_seconds: event.target.value })}/></label>
              <label style={{ fontSize: 10 }}>Limite<input type="number" min="0" style={inputStyle} value={selectedChannel.member_limit || 0} onChange={event => setSelectedChannel({ ...selectedChannel, member_limit: event.target.value })}/></label>
            </div>
            <div style={{ display: 'flex', gap: 12, fontSize: 10 }}>
              <label><input type="checkbox" checked={selectedChannel.is_private} onChange={event => setSelectedChannel({ ...selectedChannel, is_private: event.target.checked })}/> Privado</label>
              <label><input type="checkbox" checked={selectedChannel.is_archived} onChange={event => setSelectedChannel({ ...selectedChannel, is_archived: event.target.checked })}/> Arquivado</label>
              <label><input type="checkbox" checked={selectedChannel.attachments_allowed} onChange={event => setSelectedChannel({ ...selectedChannel, attachments_allowed: event.target.checked })}/> Anexos</label>
            </div>
            <div style={{ display: 'flex', gap: 6 }}><button type="submit" style={buttonStyle}>Guardar</button><button type="button" style={{ ...buttonStyle, background: 'rgba(226,232,240,.08)', color: '#f8fafc' }} onClick={() => setSelectedChannel(null)}>Cancelar</button></div>
          </form>}
        </>}

        {tab === 'categories' && server.can_manage && <>
          <strong style={{ fontSize: 12 }}>Categorias de canais</strong>
          <form onSubmit={addCategory} style={{ display: 'flex', gap: 7, margin: '9px 0 12px' }}><input style={inputStyle} value={categoryName} onChange={event => setCategoryName(event.target.value)} placeholder="Ex.: COMUNIDADE" required/><button type="submit" disabled={busy} style={buttonStyle}>Criar</button></form>
          {categories.map(category => <div key={category.id} style={{ display: 'flex', alignItems: 'center', padding: '8px 2px', borderBottom: '1px solid rgba(226,232,240,.06)', fontSize: 12 }}><span style={{ flex: 1 }}>{category.name}</span><button type="button" disabled={busy} style={{ ...quietButton, color: '#b91c1c' }} onClick={async () => { const response = await run(() => ecosystemService.deleteServerCategory(server.id, category.id)); if (response) await refreshServer(); }}>Remover</button></div>)}
        </>}

        {tab === 'roles' && server.can_manage && <>
          <strong style={{ fontSize: 12 }}>Cargos personalizados</strong>
          <form onSubmit={addRole} style={{ display: 'grid', gap: 9, margin: '9px 0 14px' }}><input style={inputStyle} value={roleName} onChange={event => setRoleName(event.target.value)} placeholder="Nome do cargo" required/><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>{PERMISSIONS.map(([value, label]) => <label key={value} style={{ fontSize: 10 }}><input type="checkbox" checked={rolePermissions.includes(value)} onChange={event => setRolePermissions(current => event.target.checked ? [...current, value] : current.filter(item => item !== value))}/> {label}</label>)}</div><button type="submit" disabled={busy} style={buttonStyle}>Criar cargo</button></form>
          {roles.map(role => <div key={role.id} style={{ padding: '9px 2px', borderBottom: '1px solid rgba(226,232,240,.06)', fontSize: 11 }}><div style={{ display: 'flex', alignItems: 'center', gap: 7 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: role.color }}/><strong style={{ flex: 1 }}>{role.name}</strong><button type="button" disabled={busy} style={{ ...quietButton, color: '#b91c1c' }} onClick={async () => { const response = await run(() => ecosystemService.deleteServerRole(server.id, role.id)); if (response) await refreshServer(); }}>Remover</button></div><div style={{ color: 'rgba(226,232,240,.5)', marginTop: 5 }}>{role.permissions.map(value => PERMISSIONS.find(([key]) => key === value)?.[1] || value).join(', ')}</div></div>)}
        </>}

        {tab === 'invites' && server.can_manage && <>
          <strong style={{ fontSize: 12 }}>Convites por link</strong>
          <form onSubmit={createInvite} style={{ display: 'grid', gap: 8, margin: '9px 0 12px' }}><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}><label style={{ fontSize: 10 }}>Usos maximos<input type="number" min="0" style={inputStyle} value={inviteForm.max_uses} onChange={event => setInviteForm({ ...inviteForm, max_uses: event.target.value })}/></label><label style={{ fontSize: 10 }}>Expira em<input type="datetime-local" style={inputStyle} value={inviteForm.expires_at} onChange={event => setInviteForm({ ...inviteForm, expires_at: event.target.value })}/></label></div><button type="submit" disabled={busy} style={buttonStyle}>Gerar convite</button></form>
          {(server.invites || []).map(invite => <div key={invite.code} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 2px', borderBottom: '1px solid rgba(226,232,240,.06)', fontSize: 10 }}><code style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{invite.code}</code><span>{invite.uses}/{invite.max_uses || '∞'}</span><button type="button" style={quietButton} onClick={() => navigator.clipboard?.writeText(invite.code)}>Copiar</button>{!invite.revoked && <button type="button" disabled={busy} style={{ ...quietButton, color: '#b91c1c' }} onClick={async () => { const response = await run(() => ecosystemService.revokeServerInvite(server.id, invite.code)); if (response) await refreshServer(); }}>Revogar</button>}</div>)}
          <strong style={{ fontSize: 12, display: 'block', margin: '16px 0 8px' }}>Pedidos de entrada</strong>
          {requests.map(request => <div key={request.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 2px', fontSize: 11 }}><span style={{ flex: 1 }}>{request.user.username}</span><button type="button" disabled={busy} style={quietButton} onClick={async () => { const response = await run(() => ecosystemService.approveServerJoinRequest(server.id, request.id, 'reject')); if (response) { setRequests(current => current.filter(item => item.id !== request.id)); await refreshServer(); } }}>Rejeitar</button><button type="button" disabled={busy} style={quietButton} onClick={async () => { const response = await run(() => ecosystemService.approveServerJoinRequest(server.id, request.id)); if (response) { onServerUpdate?.(response.data); setRequests(current => current.filter(item => item.id !== request.id)); } }}>Aprovar</button></div>)}
          {!requests.length && <div style={{ fontSize: 10, color: 'rgba(226,232,240,.45)' }}>Nenhum pedido pendente.</div>}
        </>}

        {tab === 'members' && <>
          <input style={{ ...inputStyle, marginBottom: 8 }} value={memberSearch} onChange={event => setMemberSearch(event.target.value)} placeholder="Pesquisar membro"/>
          <div style={{ fontSize: 10, color: 'rgba(226,232,240,.5)', marginBottom: 6 }}>{server.member_count || members.length} membros · {adminCount}/5 administradores</div>
          {filteredMembers.map(member => <div key={member.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 2px', borderBottom: '1px solid rgba(226,232,240,.06)', fontSize: 11 }}><span style={{ flex: 1, minWidth: 80 }}>{member.username}<small style={{ display: 'block', color: 'rgba(226,232,240,.45)' }}>{member.role}</small></span>{memberActions(member)}</div>)}
          {server.can_manage && <><div style={{ marginTop: 14, fontSize: 11, fontWeight: 650 }}>Adicionar amigo</div>{available.map(friend => <div key={friend.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 2px', fontSize: 11 }}><span style={{ flex: 1 }}>{friend.username}</span><button type="button" disabled={busy} style={quietButton} onClick={() => onAddMember(friend.id)}>Adicionar</button></div>)}{!available.length && <div style={{ padding: '9px 0', fontSize: 10, color: 'rgba(226,232,240,.45)' }}>Nenhum amigo para adicionar.</div>}</>}
        </>}

        {tab === 'moderation' && server.can_manage && <>
          <strong style={{ fontSize: 12 }}>Moderacao de membros</strong>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, margin: '9px 0 12px' }}><span style={{ fontSize: 10, flex: 1 }}>Silenciar por <input type="number" min="1" max="1440" value={muteMinutes} onChange={event => setMuteMinutes(event.target.value)} style={{ ...inputStyle, width: 60, padding: 5 }}/> min</span></div>
          {members.filter(member => member.role !== 'owner').map(member => <div key={member.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 2px', borderBottom: '1px solid rgba(226,232,240,.06)', fontSize: 11 }}><span style={{ flex: 1 }}>{member.username}</span><button type="button" disabled={busy} style={quietButton} onClick={() => run(() => ecosystemService.muteServerMember(server.id, member.id, new Date(Date.now() + Number(muteMinutes) * 60000).toISOString(), 'Moderacao'))}>Silenciar</button><button type="button" disabled={busy} style={quietButton} onClick={() => run(() => ecosystemService.unmuteServerMember(server.id, member.id))}>Liberar</button><button type="button" disabled={busy || member.role === 'admin'} style={{ ...quietButton, color: '#b91c1c' }} onClick={() => run(() => ecosystemService.banServerMember(server.id, member.id, 'Moderacao'))}>Banir</button></div>)}
          <strong style={{ fontSize: 12, display: 'block', margin: '16px 0 8px' }}>Banimentos</strong>
          {(server.bans || []).map(ban => <div key={ban.user.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 2px', fontSize: 11 }}><span style={{ flex: 1 }}>{ban.user.username}<small style={{ display: 'block', color: 'rgba(226,232,240,.45)' }}>{ban.reason}</small></span><button type="button" disabled={busy} style={quietButton} onClick={async () => { const response = await run(() => ecosystemService.unbanServerMember(server.id, ban.user.id)); if (response) await refreshServer(); }}>Remover ban</button></div>)}
        </>}

        {tab === 'audit' && server.can_manage && <>
          <strong style={{ fontSize: 12 }}>Registo de auditoria</strong>
          {auditEntries.map(entry => <div key={entry.id} style={{ padding: '9px 2px', borderBottom: '1px solid rgba(226,232,240,.06)', fontSize: 10 }}><strong>{entry.action}</strong><span style={{ color: 'rgba(226,232,240,.5)' }}> · {entry.actor.username} · {entry.target}</span><div style={{ color: 'rgba(226,232,240,.4)', marginTop: 3 }}>{new Date(entry.created_at).toLocaleString('pt-MZ')}</div></div>)}
          {!auditEntries.length && <div style={{ padding: '12px 0', fontSize: 10, color: 'rgba(226,232,240,.45)' }}>Nenhuma accao registada.</div>}
        </>}

        <button type="button" disabled={busy} onClick={onLeave} style={{ width: '100%', marginTop: 16, padding: 9, borderRadius: 9, border: '1px solid rgba(237,66,69,.25)', background: 'rgba(237,66,69,.08)', color: '#b91c1c', font: 'inherit', fontSize: 11, fontWeight: 650, cursor: 'pointer' }}>Sair do servidor</button>
      </div>}
    </div>
  );
}

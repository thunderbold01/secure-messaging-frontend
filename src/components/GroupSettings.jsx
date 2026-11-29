import React, { useEffect, useMemo, useState } from 'react';
import { ecosystemService } from '../services/api';
import { LANGUAGE_OPTIONS, REGION_OPTIONS } from '../utils/languages';

function Icon({ name, size = 18 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' };
  if (name === 'settings') return <svg {...common}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>;
  return <svg {...common}><path d="M18 6 6 18M6 6l12 12"/></svg>;
}

const control = { width: '100%', padding: '9px 10px', borderRadius: 10, border: '1px solid rgba(255,255,255,.14)', background: 'linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.035))', color: '#f8fafc', font: 'inherit', fontSize: 12, outline: 'none', boxShadow: 'inset 0 1px rgba(255,255,255,.06)' };
const labelStyle = { display: 'grid', gap: 6, fontSize: 10, color: 'rgba(226,232,240,.65)' };
const primary = { border: '1px solid rgba(255,255,255,.18)', borderRadius: 10, padding: '9px 12px', background: 'linear-gradient(180deg,#e2e8f0,#cbd5e1)', color: '#071426', font: 'inherit', fontSize: 11, fontWeight: 750, cursor: 'pointer' };
const quiet = { border: 0, background: 'transparent', color: '#e2e8f0', font: 'inherit', fontSize: 10, cursor: 'pointer' };
const danger = { ...quiet, color: '#fca5a5' };
const PERMISSIONS = [
  ['send_messages', 'Enviar mensagens'], ['send_media', 'Enviar media'], ['make_calls', 'Fazer chamadas'],
  ['manage_members', 'Gerir membros'], ['manage_roles', 'Gerir cargos'], ['moderate', 'Moderar'],
  ['pin_messages', 'Fixar mensagens'], ['delete_messages', 'Apagar mensagens'],
  ['create_polls', 'Criar enquetes'], ['create_events', 'Criar eventos'], ['upload_documents', 'Enviar documentos'],
];

export default function GroupSettings({ group, friends, onAddMember, onRemoveMember, onPromote, onDemote, onLeave, onGroupUpdate }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('members');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState({});
  const [search, setSearch] = useState('');
  const [roleName, setRoleName] = useState('');
  const [rolePermissions, setRolePermissions] = useState(['send_messages']);
  const [invite, setInvite] = useState({ max_uses: 0, expires_at: '' });
  const [requests, setRequests] = useState([]);
  const [pins, setPins] = useState([]);
  const [polls, setPolls] = useState([]);
  const [pollForm, setPollForm] = useState({ question: '', options: '' });
  const [events, setEvents] = useState([]);
  const [eventForm, setEventForm] = useState({ title: '', description: '', starts_at: '', ends_at: '', location: '', capacity: 0 });
  const [documents, setDocuments] = useState([]);
  const [logs, setLogs] = useState([]);
  const [calls, setCalls] = useState([]);
  const members = group.members || group.participants || [];
  const roles = group.roles || [];
  const available = friends.filter(friend => !members.some(member => member.id === friend.id));
  const filtered = useMemo(() => members.filter(member => member.username.toLowerCase().includes(search.toLowerCase())), [members, search]);

  useEffect(() => {
    if (!open) return;
    setSettings({
      name: group.name || '', description: group.description || '', icon_base64: group.icon_base64 || '',
      group_type: group.group_type || 'normal', is_private: group.is_private !== false,
      entry_mode: group.entry_mode || 'invite', language: group.language || 'pt', region: group.region || 'MZ',
      member_limit: group.member_limit || 0, history_visible: group.history_visible !== false,
      notification_mode: group.notification_mode || 'mentions', pinned_message: group.pinned_message || '',
    });
    setError('');
  }, [open, group.id]);

  useEffect(() => {
    if (!open) return;
    const loaders = {
      invites: () => ecosystemService.groupJoinRequests(group.id).then(response => setRequests(response.data.requests || [])),
      pins: () => ecosystemService.groupPins(group.id).then(response => setPins(response.data.messages || [])),
      polls: () => ecosystemService.groupPolls(group.id).then(response => setPolls(response.data.polls || [])),
      events: () => ecosystemService.groupEvents(group.id).then(response => setEvents(response.data.events || [])),
      documents: () => ecosystemService.groupDocuments(group.id).then(response => setDocuments(response.data.documents || [])),
      moderation: () => ecosystemService.groupModeration(group.id).then(response => setLogs(response.data.entries || [])),
      calls: () => ecosystemService.groupCalls(group.id).then(response => setCalls(response.data.calls || [])),
    };
    loaders[tab]?.().catch(() => {});
  }, [open, tab, group.id]);

  const run = async action => {
    setBusy(true); setError('');
    try { return await action(); }
    catch (requestError) { setError(requestError.response?.data?.error || 'Nao foi possivel concluir a accao.'); return null; }
    finally { setBusy(false); }
  };
  const refresh = async () => {
    const response = await ecosystemService.groupDetail(group.id);
    onGroupUpdate?.(response.data);
    return response.data;
  };
  const saveSettings = async event => {
    event.preventDefault();
    const response = await run(() => ecosystemService.updateGroupSettings(group.id, settings));
    if (response) onGroupUpdate?.(response.data);
  };
  const addRole = async event => {
    event.preventDefault();
    const response = await run(() => ecosystemService.createGroupRole(group.id, { name: roleName, permissions: rolePermissions }));
    if (response) { setRoleName(''); setRolePermissions(['send_messages']); await refresh(); }
  };
  const createInvite = async event => {
    event.preventDefault();
    const response = await run(() => ecosystemService.createGroupInvite(group.id, invite));
    if (response) { setInvite({ max_uses: 0, expires_at: '' }); await refresh(); }
  };
  const createPoll = async event => {
    event.preventDefault();
    const options = pollForm.options.split('\n').map(value => value.trim()).filter(Boolean);
    const response = await run(() => ecosystemService.createGroupPoll(group.id, { question: pollForm.question, options }));
    if (response) { setPollForm({ question: '', options: '' }); await ecosystemService.groupPolls(group.id).then(result => setPolls(result.data.polls || [])); }
  };
  const createEvent = async event => {
    event.preventDefault();
    const response = await run(() => ecosystemService.createGroupEvent(group.id, eventForm));
    if (response) { setEventForm({ title: '', description: '', starts_at: '', ends_at: '', location: '', capacity: 0 }); await ecosystemService.groupEvents(group.id).then(result => setEvents(result.data.events || [])); }
  };
  const upload = async file => {
    if (!file) return;
    const base64 = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file); });
    const response = await run(() => ecosystemService.uploadGroupDocument(group.id, { name: file.name, mime_type: file.type, file_base64: base64 }));
    if (response) await ecosystemService.groupDocuments(group.id).then(result => setDocuments(result.data.documents || []));
  };
  const download = async document => {
    const response = await ecosystemService.downloadGroupDocument(group.id, document.id);
    const binary = atob(response.data.file_base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const url = URL.createObjectURL(new Blob([bytes], { type: response.data.mime_type }));
    const link = window.document.createElement('a'); link.href = url; link.download = response.data.name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const tabButton = (id, text) => <button key={id} type="button" onClick={() => setTab(id)} style={{ flex: 1, minWidth: 72, padding: 8, borderRadius: 9, border: 0, background: tab === id ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.045)', color: tab === id ? '#fff' : 'rgba(226,232,240,.62)', font: 'inherit', fontSize: 10, fontWeight: 650, cursor: 'pointer' }}>{text}</button>;

  return (
    <div style={{ position: 'relative' }}>
      <button type="button" onClick={() => setOpen(value => !value)} aria-label="Configuracoes do grupo" title="Configuracoes do grupo" style={{ width: 32, height: 32, borderRadius: '50%', background: 'transparent', border: 'none', cursor: 'pointer', color: '#08090b', display: 'grid', placeItems: 'center' }}><Icon name="settings"/></button>
      {open && <div className="glass-panel" role="dialog" aria-label={`Configuracoes de ${group.name}`} style={{ position: 'absolute', top: 40, right: 0, width: 470, maxWidth: 'calc(100vw - 32px)', maxHeight: 'min(650px,calc(100dvh - 90px))', overflowY: 'auto', borderRadius: 18, padding: 16, zIndex: 140, color: '#f8fafc', background: 'linear-gradient(145deg,rgba(19,38,64,.98),rgba(7,20,38,.98))', border: '1px solid rgba(255,255,255,.18)', boxShadow: 'inset 0 1px rgba(255,255,255,.16), 0 30px 80px rgba(0,0,0,.45)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}><strong style={{ flex: 1, fontSize: 13 }}>#{group.public_id} {group.name}</strong><button type="button" onClick={() => setOpen(false)} aria-label="Fechar configuracoes" style={{ border: 0, background: 'transparent', color: 'rgba(226,232,240,.6)', cursor: 'pointer' }}><Icon name="close" size={16}/></button></div>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 12 }}>{tabButton('members', 'Membros')}{group.is_admin && <>{tabButton('settings', 'Configuracoes')}{tabButton('roles', 'Cargos')}{tabButton('invites', 'Convites')}{tabButton('moderation', 'Moderacao')}</>}{tabButton('pins', 'Fixadas')}{tabButton('polls', 'Enquetes')}{tabButton('events', 'Eventos')}{tabButton('documents', 'Documentos')}{tabButton('calls', 'Chamadas')}</div>
        {error && <div role="alert" style={{ padding: 9, marginBottom: 10, borderRadius: 9, background: 'rgba(239,68,68,.12)', color: '#fecaca', fontSize: 11 }}>{error}</div>}

        {tab === 'settings' && group.is_admin && <form onSubmit={saveSettings} style={{ display: 'grid', gap: 10 }}>
          <label style={labelStyle}>Nome<input required style={control} value={settings.name || ''} onChange={event => setSettings({ ...settings, name: event.target.value })}/></label>
          <label style={labelStyle}>Descricao<textarea style={{ ...control, minHeight: 70 }} value={settings.description || ''} onChange={event => setSettings({ ...settings, description: event.target.value })}/></label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
            <label style={labelStyle}>Tipo<select style={control} value={settings.group_type || 'normal'} onChange={event => setSettings({ ...settings, group_type: event.target.value })}><option value="normal">Normal</option><option value="announcement">Anuncios</option><option value="private">Privado</option><option value="temporary">Temporario</option></select></label>
            <label style={labelStyle}>Privacidade<select style={control} value={settings.is_private ? 'private' : 'public'} onChange={event => setSettings({ ...settings, is_private: event.target.value === 'private' })}><option value="private">Privado</option><option value="public">Publico</option></select></label>
            <label style={labelStyle}>Entrada<select style={control} value={settings.entry_mode || 'invite'} onChange={event => setSettings({ ...settings, entry_mode: event.target.value })}><option value="invite">Convite</option><option value="approval">Aprovacao</option></select></label>
            <label style={labelStyle}>Notificacoes<select style={control} value={settings.notification_mode || 'mentions'} onChange={event => setSettings({ ...settings, notification_mode: event.target.value })}><option value="all">Todas</option><option value="mentions">Mencoes</option><option value="none">Nenhuma</option></select></label>
            <label style={labelStyle}>Idioma<select style={control} value={settings.language || 'pt'} onChange={event => setSettings({ ...settings, language: event.target.value })}>{LANGUAGE_OPTIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
            <label style={labelStyle}>Localizacao<select style={control} value={settings.region || 'MZ'} onChange={event => setSettings({ ...settings, region: event.target.value })}>{REGION_OPTIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          </div>
          <label style={labelStyle}>Limite de membros<input type="number" min="0" style={control} value={settings.member_limit || 0} onChange={event => setSettings({ ...settings, member_limit: event.target.value })}/></label>
          <label style={{ ...labelStyle, gridTemplateColumns: 'auto 1fr', alignItems: 'center' }}><input type="checkbox" checked={settings.history_visible !== false} onChange={event => setSettings({ ...settings, history_visible: event.target.checked })}/> Historico visivel para novos membros</label>
          <label style={labelStyle}>Mensagem fixada do grupo<textarea style={control} value={settings.pinned_message || ''} onChange={event => setSettings({ ...settings, pinned_message: event.target.value })}/></label>
          <label style={labelStyle}>Fotografia<input type="file" accept="image/*" onChange={async event => { const file = event.target.files[0]; if (file) { const reader = new FileReader(); reader.onload = () => setSettings({ ...settings, icon_base64: String(reader.result).split(',')[1] }); reader.readAsDataURL(file); } }}/></label>
          <button type="submit" disabled={busy} style={primary}>Guardar configuracoes</button>
        </form>}

        {tab === 'members' && <>
          <input style={{ ...control, marginBottom: 8 }} value={search} onChange={event => setSearch(event.target.value)} placeholder="Pesquisar membro"/>
          {filtered.map(member => <div key={member.id} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 2px', borderBottom: '1px solid rgba(255,255,255,.07)', fontSize: 11, flexWrap: 'wrap' }}><span style={{ flex: 1, minWidth: 90 }}>{member.username}<small style={{ display: 'block', color: 'rgba(226,232,240,.45)' }}>{member.role}</small></span>{group.is_admin && member.role !== 'owner' && <><select style={{ ...control, width: 100, padding: 5 }} value={member.role} onChange={event => ecosystemService.updateGroupMemberRole(group.id, member.id, event.target.value, { custom_role_id: member.custom_role_id }).then(refresh)}><option value="member">Membro</option><option value="moderator">Moderador</option><option value="admin">Admin</option></select><select style={{ ...control, width: 115, padding: 5 }} value={member.custom_role_id || ''} onChange={event => ecosystemService.updateGroupMemberRole(group.id, member.id, member.role, { custom_role_id: event.target.value || null }).then(refresh)}><option value="">Sem cargo</option>{roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}</select><button type="button" style={quiet} onClick={() => member.role === 'admin' ? onDemote(member.id) : onPromote(member.id)}>{member.role === 'admin' ? 'Rebaixar' : 'Promover'}</button><button type="button" style={danger} onClick={() => onRemoveMember(member.id)}>Remover</button></>}</div>)}
          {group.is_admin && <><div style={{ marginTop: 14, fontSize: 11, fontWeight: 650 }}>Adicionar amigo</div>{available.map(friend => <div key={friend.id} style={{ display: 'flex', alignItems: 'center', padding: '7px 2px', fontSize: 11 }}><span style={{ flex: 1 }}>{friend.username}</span><button type="button" style={quiet} onClick={() => onAddMember(friend.id)}>Adicionar</button></div>)}{!available.length && <div style={{ fontSize: 10, color: 'rgba(226,232,240,.45)', padding: 8 }}>Nenhum amigo para adicionar.</div>}</>}
        </>}

        {tab === 'roles' && group.is_admin && <>
          <form onSubmit={addRole} style={{ display: 'grid', gap: 9, marginBottom: 12 }}><input required style={control} value={roleName} onChange={event => setRoleName(event.target.value)} placeholder="Nome do cargo"/><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>{PERMISSIONS.map(([value, text]) => <label key={value} style={{ fontSize: 10, color: 'rgba(226,232,240,.72)' }}><input type="checkbox" checked={rolePermissions.includes(value)} onChange={event => setRolePermissions(current => event.target.checked ? [...current, value] : current.filter(item => item !== value))}/> {text}</label>)}</div><button type="submit" disabled={busy} style={primary}>Criar cargo</button></form>
          {roles.map(role => <div key={role.id} style={{ padding: '9px 2px', borderBottom: '1px solid rgba(255,255,255,.07)', fontSize: 11 }}><div style={{ display: 'flex', alignItems: 'center', gap: 7 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: role.color }}/><strong style={{ flex: 1 }}>{role.name}</strong><button type="button" style={danger} onClick={() => run(() => ecosystemService.deleteGroupRole(group.id, role.id)).then(refresh)}>Remover</button></div><div style={{ marginTop: 5, color: 'rgba(226,232,240,.48)' }}>{role.permissions.map(value => PERMISSIONS.find(([key]) => key === value)?.[1] || value).join(', ')}</div></div>)}
        </>}

        {tab === 'invites' && group.is_admin && <>
          <form onSubmit={createInvite} style={{ display: 'grid', gap: 8, marginBottom: 12 }}><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}><label style={labelStyle}>Usos maximos<input type="number" min="0" style={control} value={invite.max_uses} onChange={event => setInvite({ ...invite, max_uses: event.target.value })}/></label><label style={labelStyle}>Expira em<input type="datetime-local" style={control} value={invite.expires_at} onChange={event => setInvite({ ...invite, expires_at: event.target.value })}/></label></div><button type="submit" disabled={busy} style={primary}>Gerar convite</button></form>
          {(group.invitations || []).map(item => <div key={item.code} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 2px', borderBottom: '1px solid rgba(255,255,255,.07)', fontSize: 10 }}><code style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.code}</code><span>{item.uses}/{item.max_uses || '∞'}</span><button type="button" style={quiet} onClick={() => navigator.clipboard?.writeText(item.code)}>Copiar</button>{!item.revoked && <button type="button" style={danger} onClick={() => run(() => ecosystemService.revokeGroupInvite(group.id, item.code)).then(refresh)}>Revogar</button>}</div>)}
          <div style={{ marginTop: 14, fontSize: 11, fontWeight: 650 }}>Pedidos de entrada</div>{requests.map(request => <div key={request.id} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 2px', fontSize: 11 }}><span style={{ flex: 1 }}>{request.user.username}</span><button type="button" style={danger} onClick={() => run(() => ecosystemService.approveGroupJoinRequest(group.id, request.id, 'reject')).then(() => setRequests(current => current.filter(item => item.id !== request.id)))}>Rejeitar</button><button type="button" style={quiet} onClick={() => run(() => ecosystemService.approveGroupJoinRequest(group.id, request.id)).then(response => { onGroupUpdate?.(response.data); setRequests(current => current.filter(item => item.id !== request.id)); })}>Aprovar</button></div>)}
        </>}

        {tab === 'pins' && <>{pins.map(message => <div key={message.id} style={{ padding: 10, marginBottom: 7, borderRadius: 10, background: 'rgba(255,255,255,.05)', fontSize: 11 }}><strong>{message.sender.username}</strong><div style={{ marginTop: 4 }}>{message.content || 'Media'}</div></div>)}{!pins.length && <div style={{ fontSize: 11, color: 'rgba(226,232,240,.45)' }}>Nenhuma mensagem fixada.</div>}</>}

        {tab === 'polls' && <>
          {group.is_admin && <form onSubmit={createPoll} style={{ display: 'grid', gap: 8, marginBottom: 12 }}><input required style={control} value={pollForm.question} onChange={event => setPollForm({ ...pollForm, question: event.target.value })} placeholder="Pergunta da enquete"/><textarea required style={control} value={pollForm.options} onChange={event => setPollForm({ ...pollForm, options: event.target.value })} placeholder="Uma opcao por linha"/><button type="submit" disabled={busy} style={primary}>Criar enquete</button></form>}
          {polls.map(poll => <div key={poll.id} style={{ padding: 11, marginBottom: 8, borderRadius: 11, background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.08)' }}><strong style={{ fontSize: 12 }}>{poll.question}</strong><div style={{ display: 'grid', gap: 6, marginTop: 8 }}>{poll.options.map((option, index) => <button key={`${option}-${index}`} type="button" disabled={poll.closed} onClick={() => run(() => ecosystemService.voteGroupPoll(group.id, poll.id, index)).then(() => ecosystemService.groupPolls(group.id).then(result => setPolls(result.data.polls || [])))} style={{ ...control, textAlign: 'left', cursor: poll.closed ? 'default' : 'pointer' }}>{option} · {poll.votes[index] || 0}</button>)}</div>{group.is_admin && !poll.closed && <button type="button" style={{ ...quiet, marginTop: 8 }} onClick={() => run(() => ecosystemService.closeGroupPoll(group.id, poll.id)).then(() => ecosystemService.groupPolls(group.id).then(result => setPolls(result.data.polls || [])))}>Encerrar</button>}</div>)}
        </>}

        {tab === 'events' && <>
          {group.is_admin && <form onSubmit={createEvent} style={{ display: 'grid', gap: 8, marginBottom: 12 }}><input required style={control} value={eventForm.title} onChange={event => setEventForm({ ...eventForm, title: event.target.value })} placeholder="Titulo do evento"/><textarea style={control} value={eventForm.description} onChange={event => setEventForm({ ...eventForm, description: event.target.value })} placeholder="Descricao"/><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}><input required type="datetime-local" style={control} value={eventForm.starts_at} onChange={event => setEventForm({ ...eventForm, starts_at: event.target.value })}/><input required type="datetime-local" style={control} value={eventForm.ends_at} onChange={event => setEventForm({ ...eventForm, ends_at: event.target.value })}/></div><div style={{ display: 'grid', gridTemplateColumns: '1fr 100px', gap: 8 }}><input style={control} value={eventForm.location} onChange={event => setEventForm({ ...eventForm, location: event.target.value })} placeholder="Local"/><input type="number" min="0" style={control} value={eventForm.capacity} onChange={event => setEventForm({ ...eventForm, capacity: event.target.value })} placeholder="Limite"/></div><button type="submit" disabled={busy} style={primary}>Criar evento</button></form>}
          {events.map(event => <div key={event.id} style={{ padding: 10, marginBottom: 7, borderRadius: 10, background: 'rgba(255,255,255,.05)', fontSize: 11 }}><strong>{event.title}</strong><div>{new Date(event.starts_at).toLocaleString('pt-MZ')} · {event.location}</div><div style={{ color: 'rgba(226,232,240,.5)', margin: '4px 0' }}>{event.registration_count}/{event.capacity || '∞'} inscritos</div><button type="button" style={quiet} onClick={() => run(() => ecosystemService.registerGroupEvent(group.id, event.id)).then(() => ecosystemService.groupEvents(group.id).then(result => setEvents(result.data.events || [])))}>Participar</button></div>)}
        </>}

        {tab === 'documents' && <>
          {group.is_admin && <label style={{ ...primary, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>Enviar documento<input type="file" style={{ display: 'none' }} onChange={event => upload(event.target.files[0])}/></label>}
          {documents.map(document => <div key={document.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 2px', borderBottom: '1px solid rgba(255,255,255,.07)', fontSize: 11 }}><span style={{ flex: 1 }}>{document.name}<small style={{ display: 'block', color: 'rgba(226,232,240,.45)' }}>{document.size} bytes</small></span><button type="button" style={quiet} onClick={() => download(document)}>Baixar</button></div>)}
        </>}

        {tab === 'moderation' && group.is_admin && <>
          {members.filter(member => member.role !== 'owner').map(member => <div key={member.id} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 2px', borderBottom: '1px solid rgba(255,255,255,.07)', fontSize: 11 }}><span style={{ flex: 1 }}>{member.username}</span><button type="button" style={quiet} onClick={() => run(() => ecosystemService.muteGroupMember(group.id, member.id, 10, 'Moderacao')).then(refresh)}>Silenciar</button><button type="button" style={danger} onClick={() => run(() => ecosystemService.banGroupMember(group.id, member.id, 'Moderacao')).then(refresh)}>Banir</button></div>)}
          {(group.bans || []).map(ban => <div key={ban.user.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 2px', fontSize: 11 }}><span style={{ flex: 1 }}>{ban.user.username}</span><button type="button" style={quiet} onClick={() => run(() => ecosystemService.unbanGroupMember(group.id, ban.user.id)).then(refresh)}>Remover ban</button></div>)}
          <div style={{ marginTop: 14, fontSize: 11, fontWeight: 650 }}>Registo de moderacao</div>{logs.map(log => <div key={log.id} style={{ padding: '8px 2px', borderBottom: '1px solid rgba(255,255,255,.07)', fontSize: 10 }}><strong>{log.action}</strong> · {log.actor.username} · {log.target}<div style={{ color: 'rgba(226,232,240,.45)' }}>{log.reason}</div></div>)}
        </>}

        {tab === 'calls' && <>
          <button type="button" disabled={busy} style={{ ...primary, marginBottom: 10 }} onClick={() => run(() => ecosystemService.startGroupCall(group.id, 'voice')).then(() => ecosystemService.groupCalls(group.id).then(result => setCalls(result.data.calls || [])))}>Iniciar chamada de voz</button>
          <button type="button" disabled={busy} style={{ ...primary, marginBottom: 10, marginLeft: 7, background: 'rgba(255,255,255,.1)', color: '#f8fafc' }} onClick={() => run(() => ecosystemService.startGroupCall(group.id, 'video')).then(() => ecosystemService.groupCalls(group.id).then(result => setCalls(result.data.calls || [])))}>Iniciar video</button>
          {calls.map(call => <div key={call.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 2px', borderBottom: '1px solid rgba(255,255,255,.07)', fontSize: 11 }}><span style={{ flex: 1 }}>{call.kind === 'video' ? 'Video' : 'Voz'} · {call.started_by.username}<small style={{ display: 'block', color: 'rgba(226,232,240,.45)' }}>{new Date(call.created_at).toLocaleString('pt-MZ')}</small></span>{!call.ended_at && <button type="button" style={danger} onClick={() => run(() => ecosystemService.endGroupCall(group.id, call.id)).then(() => ecosystemService.groupCalls(group.id).then(result => setCalls(result.data.calls || [])))}>Terminar</button>}</div>)}
        </>}

        <button type="button" disabled={busy} onClick={onLeave} style={{ width: '100%', marginTop: 16, padding: 9, borderRadius: 10, border: '1px solid rgba(239,68,68,.28)', background: 'rgba(239,68,68,.1)', color: '#fecaca', font: 'inherit', fontSize: 11, fontWeight: 650, cursor: 'pointer' }}>Sair do grupo</button>
      </div>}
    </div>
  );
}

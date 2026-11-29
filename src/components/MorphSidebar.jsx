import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import CreateCommunityModal from './CreateCommunityModal';

function Icon({ name, size = 20 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (name === 'search') return <svg {...common}><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
  if (name === 'plus') return <svg {...common}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
  if (name === 'chat') return <svg {...common}><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="13" y2="13"/></svg>;
  if (name === 'users') return <svg {...common}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/></svg>;
  if (name === 'building') return <svg {...common}><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M8 10h.01M16 10h.01M8 14h.01M16 14h.01"/></svg>;
  if (name === 'contact') return <svg {...common}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/><path d="M18 8h4M20 6v4"/></svg>;
  if (name === 'bell') return <svg {...common}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 20a2 2 0 0 1-3.4 0"/></svg>;
  if (name === 'download') return <svg {...common}><path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><path d="M5 21h14"/></svg>;
  if (name === 'logout') return <svg {...common}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;
  if (name === 'chevron') return <svg {...common}><polyline points="9 18 15 12 9 6"/></svg>;
  if (name === 'close') return <svg {...common}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
  if (name === 'settings') return <svg {...common}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>;
  return <svg {...common}><circle cx="12" cy="12" r="9"/></svg>;
}

const avatarGradients = [
  'linear-gradient(135deg,#1e40af,#3b82f6)', 'linear-gradient(135deg,#065f46,#10b981)',
  'linear-gradient(135deg,#7c2d12,#f59e0b)', 'linear-gradient(135deg,#4c1d95,#8b5cf6)',
  'linear-gradient(135deg,#1e3a5f,#2563eb)', 'linear-gradient(135deg,#831843,#ec4899)',
];
const avatarBackground = name => avatarGradients[(name || '?').charCodeAt(0) % avatarGradients.length];

function Avatar({ name, size = 40, online, kind = 'user' }) {
  return <span className={`ref-chat-avatar ${kind}`} style={{ width: size, height: size, minWidth: size, background: kind === 'group' ? 'linear-gradient(135deg,#1e3a5f,#2563eb)' : kind === 'community' ? 'linear-gradient(135deg,#1a1a3e,#4c1d95)' : avatarBackground(name), borderRadius: kind === 'user' ? '50%' : undefined }}>{(name || '?').charAt(0).toUpperCase()}{online !== undefined && <span className={`ref-status-indicator ${online ? 'online' : 'offline'}`}/>}</span>;
}

function Section({ title, count, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return <><button type="button" className={`ref-section-header ${open ? '' : 'collapsed'}`} onClick={() => setOpen(value => !value)} aria-expanded={open}><h3>{title}<span className="ref-section-count">{count}</span></h3><span className="ref-section-toggle">▼</span></button>{open && children}</>;
}

export default function MorphSidebar({
  isMobile, user, friends, requests, groups, activeGroup, servers, activeServer, channels, channelCategories = [], activeChannel,
  channelPresence, serverLookup, onDismissServerLookup, onJoinServerLookup, showAiChat, selFriend, showRequests, notificationsEnabled, apkAvailable,
  onOpenConversations, onAddFriend, onOpenAi, onOpenContacts, onSelectFriend, onSelectGroup, onCreateGroup,
  onSearchEcosystem, onSelectServer, onCreateServer, onJoinServer, onSelectChannel, onToggleRequests,
  onAcceptRequest, onRejectRequest, onToggleNotifications, onLogout, onApkDownload, onExpandedChange,
}) {
  const [mainSidebarOpen, setMainSidebarOpen] = useState(true);
  const [search, setSearch] = useState('');
  const [createMode, setCreateMode] = useState(null);
  const [serverMenuOpen, setServerMenuOpen] = useState(false);
  const deferredSearch = useDeferredValue(search);
  const term = deferredSearch.trim().toLowerCase();

  useEffect(() => { onExpandedChange?.(mainSidebarOpen); }, [mainSidebarOpen, onExpandedChange]);
  useEffect(() => { if (activeServer?.id) setServerMenuOpen(true); }, [activeServer?.id]);
  useEffect(() => { const timeout = setTimeout(() => onSearchEcosystem?.(deferredSearch), 250); return () => clearTimeout(timeout); }, [deferredSearch, onSearchEcosystem]);

  const filteredGroups = useMemo(() => groups.filter(group => !term || group.name.toLowerCase().includes(term) || String(group.public_id).includes(term.replace('#',''))), [groups, term]);
  const filteredServers = useMemo(() => servers.filter(server => !term || server.name.toLowerCase().includes(term) || String(server.public_id).includes(term.replace('#',''))), [servers, term]);
  const filteredFriends = useMemo(() => friends.filter(friend => !term || friend.username.toLowerCase().includes(term)), [friends, term]);
  const orderedChannels = useMemo(() => {
    const order = new Map(channelCategories.map((category, index) => [category.id, index + 1]));
    return [...channels].sort((a, b) => (order.get(a.category_id) || 0) - (order.get(b.category_id) || 0) || (a.position || 0) - (b.position || 0));
  }, [channels, channelCategories]);
  const openServer = server => { setServerMenuOpen(true); setMainSidebarOpen(true); onSelectServer(server); };
  const channelKind = kind => ({ voice: 'Canal de voz', video: 'Video conferencia', announcement: 'Anuncios', forum: 'Forum de discussao', private: 'Chat privado', temporary: 'Chat temporario', text: 'Chat de texto' }[kind] || kind);
  const channelSymbol = kind => ({ voice: 'S', video: 'V', announcement: 'A', forum: 'F', private: 'P', temporary: 'T', text: '#' }[kind] || '#');

  return <div className="ref-sidebar-group">
    <nav className="ref-icon-rail" aria-label="Navegacao principal">
      <button type="button" className="ref-nav-logo ref-tooltip" data-tooltip="ChatAAEE" onClick={() => setMainSidebarOpen(value => !value)}>C</button>
      <div className="ref-nav-divider"/>
      <button type="button" className={`ref-nav-icon-btn ref-tooltip ${!activeGroup && !activeServer && !selFriend ? 'active' : ''}`} data-tooltip="Inicio" onClick={onOpenConversations}><Icon name="chat"/></button>
      <button type="button" className={`ref-nav-icon-btn ref-tooltip ${activeGroup ? 'active' : ''}`} data-tooltip="Grupos" onClick={() => { setMainSidebarOpen(true); document.querySelector('.ref-main-sidebar')?.scrollTo({ top: 0 }); }}><Icon name="users"/>{groups.length > 0 && <span className="ref-nav-badge">{groups.length}</span>}</button>
      <button type="button" className={`ref-nav-icon-btn ref-tooltip ${activeServer ? 'active' : ''}`} data-tooltip="Comunidades" onClick={() => setMainSidebarOpen(true)}><Icon name="building"/>{servers.length > 0 && <span className="ref-nav-badge">{servers.length}</span>}</button>
      <button type="button" className={`ref-nav-icon-btn ref-tooltip ${notificationsEnabled ? 'active' : ''}`} data-tooltip="Notificacoes" onClick={onToggleNotifications}><Icon name="bell"/>{requests.length > 0 && <span className="ref-nav-badge">{requests.length}</span>}</button>
      <div className="ref-nav-spacer"/>
      <button type="button" className="ref-nav-icon-btn ref-tooltip" data-tooltip="Definicoes" onClick={() => setMainSidebarOpen(true)}><Icon name="settings"/></button>
      <button type="button" className="ref-nav-icon-btn ref-tooltip" data-tooltip={apkAvailable ? 'Baixar APK' : 'APK em preparacao'} onClick={onApkDownload}><Icon name="download"/></button>
      <button type="button" className="ref-nav-icon-btn ref-tooltip" data-tooltip="Terminar sessao" onClick={onLogout}><Icon name="logout" size={18}/></button>
    </nav>

    {mainSidebarOpen && <aside className="ref-main-sidebar">
      <div className="ref-sidebar-header">
        <div className="ref-sidebar-header-top"><div className="ref-sidebar-title"><h1>ChatAAEE</h1><span className="subtitle">Pessoal · Social · Comunidade</span></div><div className="ref-header-actions"><button type="button" className="ref-header-btn" title="Novo chat" onClick={onOpenConversations}><Icon name="chat" size={16}/></button><button type="button" className="ref-header-btn" title="Fechar menu" onClick={() => setMainSidebarOpen(false)}><Icon name="close" size={16}/></button></div></div>
        <label className="ref-search-container"><span className="ref-search-icon"><Icon name="search" size={14}/></span><input className="ref-search-input" value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar amigo, #ID, grupo ou servidor..." aria-label="Buscar amigo, grupo ou servidor"/></label>
      </div>
      <div className="ref-sidebar-nav">
        <button type="button" className="ref-nav-action" onClick={onOpenConversations}><span className="ref-action-icon"><Icon name="chat" size={16}/></span>Conversas</button>
        <button type="button" className="ref-nav-action" aria-label="Adicionar amigo" onClick={onAddFriend}><span className="ref-action-icon"><Icon name="plus" size={16}/></span>Adicionar amigo</button>
        <button type="button" className="ref-nav-action primary" aria-label="Novo grupo" onClick={() => setCreateMode('group')}><span className="ref-action-icon"><Icon name="users" size={16}/></span>Novo grupo</button>
        <button type="button" className="ref-nav-action" aria-label="Novo servidor" onClick={() => setCreateMode('server')}><span className="ref-action-icon"><Icon name="building" size={16}/></span>Novo servidor</button>
        <button type="button" className="ref-nav-action" onClick={onOpenContacts}><span className="ref-action-icon"><Icon name="contact" size={16}/></span>Contactos</button>
        <button type="button" className="ref-nav-action" onClick={onToggleNotifications}><span className="ref-action-icon"><Icon name="bell" size={16}/></span>Notificacoes<span style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: '50%', background: notificationsEnabled ? 'var(--accent-green)' : 'var(--text-muted)' }}/></button>
      </div>
      <div className="ref-sidebar-content">
        {serverLookup && <div className="ref-request-card" style={{ margin: '4px 2px 10px' }}><strong style={{ fontSize: '.82rem' }}>#{serverLookup.public_id} {serverLookup.name}</strong><div className="ref-muted" style={{ margin: '4px 0 9px' }}>{serverLookup.is_public ? 'Servidor publico' : 'Servidor privado'} · {serverLookup.member_count || 0} membros</div><div style={{ display: 'flex', gap: 6 }}><button type="button" className="ref-btn ref-btn-primary" style={{ padding: '6px 12px', fontSize: '.72rem' }} onClick={onJoinServerLookup}>Entrar</button><button type="button" className="ref-btn ref-btn-secondary" style={{ padding: '6px 12px', fontSize: '.72rem' }} onClick={onDismissServerLookup}>Fechar</button></div></div>}
        <Section title="Grupos" count={filteredGroups.length}>{filteredGroups.map(group => <button type="button" key={group.id} className={`ref-chat-item ${activeGroup?.id === group.id ? 'active' : ''}`} onClick={() => onSelectGroup(group)}><Avatar name={group.name} kind="group"/><span className="ref-chat-info"><span className="ref-chat-info-top"><span className="ref-chat-name">#{group.public_id} {group.name}</span><span className="ref-chat-meta">{group.participant_count} membros</span></span><span className="ref-chat-info-bottom"><span className="ref-chat-preview">Canal seguro</span></span></span></button>)}</Section>
        <Section title="Comunidades" count={filteredServers.length}>{filteredServers.map(server => <button type="button" key={server.id} className={`ref-chat-item ${activeServer?.id === server.id ? 'active' : ''}`} onClick={async () => { if (server.is_member) { openServer(server); return; } const joined = await onJoinServer?.(server); if (joined) openServer({ ...server, is_member: true }); }} style={{ opacity: server.is_member ? 1 : .65 }}><Avatar name={server.name} kind="community"/><span className="ref-chat-info"><span className="ref-chat-info-top"><span className="ref-chat-name">#{server.public_id} {server.name}</span><span className="ref-chat-meta">{server.member_count || 0} membros</span></span><span className="ref-chat-info-bottom"><span className="ref-chat-preview">{server.is_public ? 'Publico' : 'Privado'}</span></span></span></button>)}</Section>
        {requests.length > 0 && <Section title="Pedidos de amizade" count={requests.length}>{requests.slice(0, showRequests ? requests.length : 3).map(request => <div className="ref-request-card" key={request.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 10, marginBottom: 6 }}><Avatar name={request.remetente} size={32}/><span style={{ flex: 1, minWidth: 0, fontSize: '.76rem' }}>{request.remetente}</span><button type="button" className="ref-member-action-btn" title="Aceitar" onClick={() => onAcceptRequest(request.id)}>✓</button><button type="button" className="ref-member-action-btn danger" title="Recusar" onClick={() => onRejectRequest(request.id)}>×</button></div>)}</Section>}
        <Section title="Conversas" count={filteredFriends.length}>{filteredFriends.map(friend => <button type="button" key={friend.id} className={`ref-chat-item ${selFriend?.id === friend.id && !activeGroup && !activeServer ? 'active' : ''}`} onClick={() => onSelectFriend(friend)}><Avatar name={friend.username} online={friend.online}/><span className="ref-chat-info"><span className="ref-chat-info-top"><span className="ref-chat-name">{friend.username}</span><span className="ref-chat-meta">Canal seguro</span></span><span className="ref-chat-info-bottom"><span className="ref-chat-preview">{friend.online ? 'Online' : 'Offline'}</span></span></span></button>)}{!filteredFriends.length && <div className="ref-empty">Nenhuma conversa encontrada.</div>}</Section>
      </div>
      <button type="button" className="ref-download-bar" onClick={onApkDownload}><span className="ref-download-left"><Icon name="download" size={16}/>Baixar para Android</span><span className="ref-download-right">APK</span></button>
      <div className="ref-profile-card"><div className="ref-profile-avatar">{user?.username?.charAt(0).toUpperCase()}<span className="status"/></div><div className="ref-profile-info"><div className="ref-profile-name">{user?.username}</div><div className="ref-profile-status"><span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent-blue)' }}/>Online</div></div><div className="ref-profile-actions"><button type="button" className="ref-profile-btn" title="Definicoes" onClick={() => setMainSidebarOpen(true)}><Icon name="settings" size={14}/></button><button type="button" className="ref-profile-btn" title="Terminar sessao" onClick={onLogout}><Icon name="logout" size={14}/></button></div></div>
    </aside>}

    {activeServer && serverMenuOpen && <aside className="ref-channel-sidebar">
      <div className="ref-channel-header"><div className="ref-channel-header-info"><div className="ref-channel-header-icon">#</div><div className="ref-channel-header-text"><h2>#{activeServer.public_id} {activeServer.name}</h2><span>{activeServer.member_count || 0} membros</span></div></div><button type="button" className="ref-header-btn" title="Voltar ao menu principal" onClick={() => setServerMenuOpen(false)}><Icon name="chevron" size={14} style={{ transform: 'rotate(180deg)' }}/></button></div>
      <div className="ref-sidebar-content" style={{ paddingTop: 4 }}>
        {orderedChannels.map((channel, index) => {
          const category = channelCategories.find(item => item.id === channel.category_id);
          const showCategory = Boolean(category && (index === 0 || orderedChannels[index - 1]?.category_id !== channel.category_id));
          const presence = channelPresence?.[channel.id] || [];
          return <div key={channel.id}>{showCategory && <div className="ref-channel-section-title" style={{ marginTop: 14 }}>{category.name}</div>}<button type="button" className={`ref-channel-item ${activeChannel?.id === channel.id ? 'active' : ''}`} onClick={() => onSelectChannel(channel)}><span className="ref-channel-icon">{channelSymbol(channel.kind)}</span><span className="ref-channel-name">{channel.name}</span><span className="ref-channel-type">{channelKind(channel.kind)}</span></button>{presence.length > 0 && <div className="ref-channel-presence">{presence.map(member => <span key={member.id}>{member.username}</span>)}</div>}</div>;
        })}
        {!channels.length && <div className="ref-empty">Nenhum canal criado.</div>}
      </div>
      <div className="ref-channel-footer">Para criar ou gerir canais, use a engrenagem no cabecalho do servidor.</div>
    </aside>}
    {createMode && <CreateCommunityModal mode={createMode} friends={friends} onClose={() => setCreateMode(null)} onSubmit={createMode === 'group' ? onCreateGroup : onCreateServer}/>}
  </div>;
}

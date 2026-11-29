import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import CommunitySection from './CommunitySection';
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
  return <svg {...common}><circle cx="12" cy="12" r="9"/></svg>;
}

function Avatar({ name, size = 38, online, active = false }) {
  const backgrounds = ['linear-gradient(145deg,#334155,#172554)', 'linear-gradient(145deg,#475569,#1e293b)', 'linear-gradient(145deg,#1e3a5f,#0f172a)'];
  const background = backgrounds[(name || '?').charCodeAt(0) % backgrounds.length];
  return <span style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}><span style={{ width: size, height: size, borderRadius: '50%', background, color: '#f8fafc', display: 'grid', placeItems: 'center', fontWeight: 750, fontSize: size * .38, boxShadow: active ? '0 0 0 3px rgba(255,255,255,.14)' : 'inset 0 1px rgba(255,255,255,.2), 0 6px 14px rgba(0,0,0,.2)' }}>{(name || '?').charAt(0).toUpperCase()}</span>{online !== undefined && <span style={{ position: 'absolute', right: -1, bottom: -1, width: 10, height: 10, borderRadius: '50%', background: online ? '#e2e8f0' : 'rgba(255,255,255,.25)', border: '2px solid #132640' }}/>}</span>;
}

function RailButton({ icon, label, onClick, active = false, badge = 0 }) {
  return <button type="button" className="lg-rail-button" data-tooltip={label} aria-label={label} onClick={onClick} style={{ background: active ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.055)', color: active ? '#fff' : 'rgba(226,232,240,.68)' }}><Icon name={icon}/>{badge > 0 && <span className="lg-badge">{badge}</span>}</button>;
}

function NavButton({ icon, label, onClick, active = false, trailing }) {
  return <button type="button" aria-label={label} onClick={onClick} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 13, border: '1px solid rgba(255,255,255,.1)', cursor: 'pointer', color: active ? '#fff' : 'rgba(226,232,240,.76)', background: active ? 'linear-gradient(180deg,rgba(255,255,255,.17),rgba(255,255,255,.08))' : 'linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.025))', boxShadow: active ? 'inset 0 1px rgba(255,255,255,.16), 0 8px 18px rgba(0,0,0,.18)' : 'inset 0 1px rgba(255,255,255,.05)', font: 'inherit', fontSize: 13, fontWeight: active ? 650 : 550, textAlign: 'left', transition: 'background .2s ease, border-color .2s ease, transform .2s ease' }}><Icon name={icon} size={18}/><span style={{ flex: 1 }}>{label}</span>{trailing}</button>;
}

export default function MorphSidebar({
  isMobile, user, friends, requests, groups, activeGroup, servers, activeServer, channels, channelCategories = [], activeChannel,
  channelPresence, serverLookup, onDismissServerLookup, onJoinServerLookup, showAiChat, selFriend, showRequests, notificationsEnabled, apkAvailable,
  onOpenConversations, onAddFriend, onOpenAi, onOpenContacts, onSelectFriend, onSelectGroup, onCreateGroup,
  onSearchEcosystem, onSelectServer, onCreateServer, onJoinServer, onSelectChannel, onToggleRequests,
  onAcceptRequest, onRejectRequest, onToggleNotifications, onLogout, onApkDownload, onExpandedChange,
}) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [search, setSearch] = useState('');
  const [createMode, setCreateMode] = useState(null);
  const [serverMenuOpen, setServerMenuOpen] = useState(false);
  const deferredSearch = useDeferredValue(search);
  const searchRef = useRef(null);
  const expanded = isMobile || hovered || pinned || searchFocused;

  useEffect(() => { onExpandedChange?.(false); }, [onExpandedChange]);
  useEffect(() => { if (activeServer?.id) { setServerMenuOpen(true); setPinned(true); } }, [activeServer?.id]);
  useEffect(() => { const timeout = setTimeout(() => onSearchEcosystem?.(deferredSearch), 250); return () => clearTimeout(timeout); }, [deferredSearch, onSearchEcosystem]);

  const filteredFriends = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();
    return term ? friends.filter(friend => friend.username.toLowerCase().includes(term)) : friends;
  }, [friends, deferredSearch]);
  const orderedChannels = useMemo(() => {
    const order = new Map(channelCategories.map((category, index) => [category.id, index + 1]));
    return [...channels].sort((a, b) => (order.get(a.category_id) || 0) - (order.get(b.category_id) || 0) || (a.position || 0) - (b.position || 0));
  }, [channels, channelCategories]);

  const focusSearch = () => { setPinned(true); requestAnimationFrame(() => searchRef.current?.focus()); };
  const openServer = server => { setServerMenuOpen(true); setPinned(true); onSelectServer(server); };

  return (
    <aside className="lg-shell" data-expanded={expanded} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <style>{`
        .lg-shell{position:relative;width:80px;height:calc(100% - 24px);margin:12px;flex-shrink:0;border-radius:26px;background:radial-gradient(120% 90% at 10% 0%,rgba(71,85,105,.34),transparent 46%),linear-gradient(155deg,rgba(19,38,64,.9),rgba(7,20,38,.88));backdrop-filter:blur(30px) saturate(135%);-webkit-backdrop-filter:blur(30px) saturate(135%);border:1px solid rgba(255,255,255,.16);box-shadow:inset 0 1px rgba(255,255,255,.2),inset 0 -1px rgba(255,255,255,.045),0 24px 60px rgba(0,0,0,.38);font-family:'Inter','Segoe UI',sans-serif;color:#f8fafc;z-index:60;transition:width .35s cubic-bezier(.4,0,.2,1),box-shadow .3s ease}
        .lg-shell[data-expanded="true"]{width:300px}.lg-shell[data-expanded="true"] .lg-rail{display:none}
        .lg-shell::before{content:'';position:absolute;inset:1px;border-radius:inherit;pointer-events:none;background:linear-gradient(135deg,rgba(255,255,255,.12),transparent 28%,transparent 72%,rgba(255,255,255,.035));z-index:3}
        .lg-shell::after{content:'';position:absolute;left:14%;right:14%;bottom:-9px;height:18px;border-radius:50%;background:rgba(0,0,0,.22);filter:blur(12px);z-index:-1}
        .lg-rail{height:100%;display:flex;flex-direction:column;align-items:center;padding:20px 12px;position:relative;z-index:2}
        .lg-logo{width:48px;height:48px;background:linear-gradient(145deg,#475569,#172554);border-radius:15px;display:grid;place-items:center;font-weight:700;font-size:24px;color:#fff;margin-bottom:16px;box-shadow:inset 0 1px rgba(255,255,255,.24),0 10px 24px rgba(0,0,0,.28);position:relative;overflow:hidden;flex-shrink:0;border:1px solid rgba(255,255,255,.14)}
        .lg-logo::after{content:'';position:absolute;inset:0;background:linear-gradient(145deg,rgba(255,255,255,.16),transparent 45%)}
        .lg-toggle{width:32px;height:32px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);border-radius:9px;display:grid;placeItems:center;cursor:pointer;margin-bottom:16px;color:rgba(226,232,240,.76)}
        .lg-rail-stack{flex:1;display:flex;flex-direction:column;align-items:center;gap:8px;width:100%;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-y;scrollbar-width:none;overscroll-behavior:contain;min-height:0}
        .lg-rail-button{position:relative;width:56px;height:56px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.1);border-radius:15px;display:grid;place-items:center;cursor:pointer;transition:all .2s ease;flex-shrink:0;box-shadow:inset 0 1px rgba(255,255,255,.05)}
        .lg-rail-button:hover{background:rgba(255,255,255,.13)!important;border-color:rgba(255,255,255,.2)!important;transform:translateX(3px)!important;color:#fff!important}
        .lg-rail-button[data-tooltip]::after{content:attr(data-tooltip);position:absolute;left:100%;margin-left:12px;padding:8px 12px;background:rgba(7,20,38,.96);border:1px solid rgba(255,255,255,.14);border-radius:9px;color:#fff;font-size:12px;white-space:nowrap;opacity:0;pointer-events:none;transition:all .2s ease;z-index:200;box-shadow:0 10px 30px rgba(0,0,0,.3)}
        .lg-rail-button[data-tooltip]:hover::after{opacity:1}
        .lg-badge{position:absolute;top:-4px;right:-4px;background:#e2e8f0;color:#071426;font-size:10px;font-weight:800;min-width:20px;height:20px;padding:0 4px;border-radius:10px;display:grid;place-items:center;box-shadow:0 4px 10px rgba(0,0,0,.25)}
        .lg-divider{width:40px;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.2),transparent);margin:8px 0;flex-shrink:0}
        .lg-avatar-button{width:48px;height:48px;background:transparent;border:0;display:grid;place-items:center;cursor:pointer;border-radius:50%;flex-shrink:0}
        .lg-panel{position:relative;width:100%;height:100%;background:transparent;border:0;padding:20px 16px;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.18) transparent;z-index:5}
        .lg-server-panel{position:absolute!important;left:calc(100% + 12px)!important;top:0;width:280px;height:100%;background:radial-gradient(120% 80% at 0% 0%,rgba(71,85,105,.28),transparent 50%),linear-gradient(155deg,rgba(19,38,64,.98),rgba(7,20,38,.97))!important;border:1px solid rgba(255,255,255,.17)!important;border-radius:26px;box-shadow:inset 0 1px rgba(255,255,255,.18),0 28px 70px rgba(0,0,0,.46)!important;z-index:20!important;backdrop-filter:blur(28px)}
        .lg-panel-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,.1)}
        .lg-panel-title{font-size:18px;font-weight:700;color:#fff;display:flex;align-items:center;gap:10px}
        .lg-panel-title small{display:block;font-size:10px;font-weight:400;color:rgba(226,232,240,.52);margin-top:2px}
        .lg-close{width:32px;height:32px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.11);border-radius:9px;display:grid;place-items:center;cursor:pointer;color:rgba(226,232,240,.72)}
        .lg-search{display:flex;align-items:center;gap:9px;padding:10px 11px;border-radius:12px;background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.03));border:1px solid rgba(255,255,255,.11);color:rgba(226,232,240,.55);margin-bottom:14px;box-shadow:inset 0 1px rgba(255,255,255,.05)}
        .lg-search:focus-within{border-color:rgba(255,255,255,.28);background:rgba(255,255,255,.1)}
        .lg-search input{width:100%;min-width:0;border:0;outline:0;background:transparent;color:#fff;font:inherit;font-size:12px}
        .lg-search input::placeholder{color:rgba(226,232,240,.45)}
        .lg-nav{display:flex;flex-direction:column;gap:8px;margin-bottom:6px}
        .lg-section{padding:14px 10px 7px;font-size:10px;font-weight:700;color:rgba(226,232,240,.5);letter-spacing:.06em}
        .lg-row{width:100%;display:flex;align-items:center;gap:10px;padding:10px;border:1px solid transparent;border-radius:12px;background:transparent;color:#fff;cursor:pointer;font:inherit;text-align:left;transition:all .2s ease}
        .lg-row:hover{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.1)}
        .lg-row[data-active="true"]{background:linear-gradient(180deg,rgba(255,255,255,.15),rgba(255,255,255,.07));border-color:rgba(255,255,255,.16);box-shadow:inset 0 1px rgba(255,255,255,.1)}
        .lg-copy{flex:1;min-width:0}.lg-name{font-size:13px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff}.lg-status{margin-top:3px;font-size:11px;color:rgba(226,232,240,.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .lg-actions{display:flex;gap:6px}.lg-actions button{flex:1;border:0;border-radius:8px;padding:7px;font:inherit;font-size:10px;font-weight:650;cursor:pointer}.lg-accept{background:#e2e8f0;color:#071426}.lg-reject{background:rgba(255,255,255,.1);color:rgba(226,232,240,.75)}
        .lg-request{padding:10px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);margin-bottom:7px}
        .lg-apk{width:100%;display:flex;align-items:center;gap:9px;padding:10px 11px;border-radius:11px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#fff;text-decoration:none;font:inherit;font-size:11px;font-weight:600;margin:12px 0 4px;cursor:pointer}
        .lg-profile{display:flex;align-items:center;gap:9px;padding:12px 10px 0;border-top:1px solid rgba(255,255,255,.1);margin-top:12px}
        .lg-logout{width:30px;height:30px;border-radius:8px;border:0;background:rgba(255,255,255,.07);color:rgba(226,232,240,.6);display:grid;placeItems:center;cursor:pointer;flex-shrink:0}
        .lg-mini{width:22px;height:22px;border-radius:7px;background:linear-gradient(145deg,rgba(255,255,255,.16),rgba(255,255,255,.05));color:#fff;display:grid;place-items:center;font-size:9px;font-weight:700;flex-shrink:0;border:1px solid rgba(255,255,255,.09)}
        .section-label{padding:14px 10px 7px;font-size:10px;font-weight:700;color:rgba(226,232,240,.5);letter-spacing:.06em}
        .friend-row{width:100%;display:flex;align-items:center;gap:10px;padding:10px;border:1px solid transparent;border-radius:12px;background:transparent;color:#fff;cursor:pointer;font:inherit;text-align:left}
        .friend-row:hover{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.1)}
        .friend-row[data-active="true"]{background:rgba(255,255,255,.13);border-color:rgba(255,255,255,.16)}
        .friend-copy{flex:1;min-width:0}.friend-name{font-size:13px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff}.friend-status{margin-top:3px;font-size:11px;color:rgba(226,232,240,.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .request-card{padding:10px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);margin-bottom:7px}
        @media(max-width:767px){.lg-shell{width:72px;margin:8px;height:calc(100% - 16px);border-radius:22px}.lg-shell[data-expanded="true"]{width:min(300px,calc(100vw - 24px))}.lg-rail{padding:16px 8px}.lg-logo{width:44px;height:44px}.lg-rail-button{width:50px;height:50px}.lg-server-panel{left:0!important;width:100%!important;border-radius:22px!important}.lg-rail-button[data-tooltip]::after{display:none}.lg-panel{padding-bottom:calc(18px + env(safe-area-inset-bottom))}}
        @media(prefers-reduced-motion:reduce){.lg-shell,.lg-panel,.lg-rail-button,.lg-row{transition:none!important}}
      `}</style>

      <div className="lg-rail">
        <button type="button" className="lg-logo" aria-label={pinned ? 'Recolher menu' : 'Fixar menu'} onClick={() => setPinned(value => !value)}>C</button>
        <button type="button" className="lg-toggle" aria-label={pinned ? 'Recolher menu' : 'Expandir menu'} onClick={() => setPinned(value => !value)}><Icon name="chevron" size={16}/></button>
        <div className="lg-rail-stack">
          <RailButton icon="search" label="Buscar" onClick={focusSearch}/>
          <RailButton icon="plus" label="Adicionar amigo" onClick={onAddFriend}/>
          <div className="lg-divider"/>
          <RailButton icon="chat" label="Conversas" active={!showAiChat && !activeGroup && !activeServer} badge={requests.length} onClick={onOpenConversations}/>
          <RailButton icon="users" label="Grupos" active={Boolean(activeGroup)} onClick={() => setPinned(true)}/>
          <RailButton icon="building" label="Comunidades" active={Boolean(activeServer)} onClick={() => setPinned(true)}/>
          <RailButton icon="contact" label="Contactos" onClick={onOpenContacts}/>
          <RailButton icon="bell" label="Notificacoes" active={notificationsEnabled} onClick={onToggleNotifications}/>
          <RailButton icon="download" label={apkAvailable ? 'Baixar APK' : 'APK em preparacao'} onClick={onApkDownload}/>
          <div className="lg-divider"/>
          {friends.slice(0, 6).map(friend => <button type="button" className="lg-avatar-button" key={friend.id} data-tooltip={friend.username} aria-label={friend.username} onClick={() => onSelectFriend(friend)}><Avatar name={friend.username} online={friend.online} active={!showAiChat && selFriend?.id === friend.id}/></button>)}
        </div>
        <button type="button" className="lg-avatar-button" data-tooltip={user?.username} aria-label="Abrir perfil" onClick={() => setPinned(true)}><Avatar name={user?.username} online size={34}/></button>
        <button type="button" className="lg-logout" aria-label="Terminar sessao" onClick={onLogout}><Icon name="logout" size={14}/></button>
      </div>

      {expanded && <>
        {serverMenuOpen && activeServer && <div className="lg-panel lg-server-panel">
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
            <div className="lg-panel-header"><button type="button" className="lg-close" aria-label="Voltar ao menu principal" onClick={() => setServerMenuOpen(false)}><Icon name="chevron" size={16} style={{ transform: 'rotate(180deg)' }}/></button><div className="lg-panel-title" style={{ flex: 1, marginLeft: 10 }}><span className="lg-mini">#</span><div>#{activeServer.public_id} {activeServer.name}<small>{activeServer.member_count || 0} membros</small></div></div></div>
            <div className="lg-section">CANAIS DO SERVIDOR</div>
            {orderedChannels.map((channel, index) => {
              const members = channelPresence?.[channel.id] || [];
              const category = channelCategories.find(item => item.id === channel.category_id);
              const showCategory = Boolean(category && (index === 0 || orderedChannels[index - 1]?.category_id !== channel.category_id));
              return <div key={channel.id}>{showCategory && <div className="lg-section" style={{ paddingTop: 12 }}>{category.name}</div>}<button type="button" className="lg-row" data-active={activeChannel?.id === channel.id} onClick={() => onSelectChannel(channel)}><span className="lg-mini">{channel.kind === 'voice' ? 'S' : channel.kind === 'video' ? 'V' : channel.kind === 'announcement' ? 'A' : channel.kind === 'forum' ? 'F' : channel.kind === 'private' ? 'P' : channel.kind === 'temporary' ? 'T' : '#'}</span><span className="lg-copy"><span className="lg-name">{channel.name}</span><span className="lg-status">{channel.kind === 'voice' ? 'Canal de voz' : channel.kind === 'video' ? 'Video conferencia' : channel.kind === 'announcement' ? 'Anuncios' : channel.kind === 'forum' ? 'Forum de discussao' : channel.kind === 'private' ? 'Chat privado' : channel.kind === 'temporary' ? 'Chat temporario' : 'Chat de texto'}</span></span></button>{members.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '2px 8px 8px 42px' }}>{members.map(member => <span key={member.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 6px', borderRadius: 7, background: 'rgba(255,255,255,.07)', color: 'rgba(226,232,240,.7)', fontSize: 9 }}>{member.username}</span>)}</div>}</div>;
            })}
            {!channels.length && <div style={{ padding: '18px 10px', color: 'rgba(226,232,240,.4)', fontSize: 11, textAlign: 'center' }}>Nenhum canal criado.</div>}
            <div style={{ marginTop: 'auto', padding: '12px 10px 0', borderTop: '1px solid rgba(255,255,255,.1)', fontSize: 10, color: 'rgba(226,232,240,.42)', lineHeight: 1.5 }}>Para criar ou gerir canais, use a engrenagem no cabecalho do servidor.</div>
          </div>
        </div>}
        <div className="lg-panel lg-main-panel">
          <div className="lg-panel-header"><div className="lg-panel-title"><span className="lg-mini">C</span><div>ChatAAEE<small>Pessoal · Social · Comunidade</small></div></div><button type="button" className="lg-close" aria-label="Fechar menu" onClick={() => { setPinned(false); setHovered(false); }}><Icon name="close" size={16}/></button></div>
          <label className="lg-search"><Icon name="search" size={16}/><input ref={searchRef} value={search} onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)} onChange={event => setSearch(event.target.value)} placeholder="Buscar amigo, #ID, grupo ou servidor..." aria-label="Buscar amigo, grupo ou servidor"/></label>
          {serverLookup && <div style={{ position: 'absolute', top: 112, left: 16, right: 16, zIndex: 20, padding: 14, borderRadius: 14, background: 'rgba(7,20,38,.97)', border: '1px solid rgba(255,255,255,.18)', boxShadow: '0 18px 45px rgba(0,0,0,.4)' }}><strong style={{ fontSize: 13 }}>#{serverLookup.public_id} {serverLookup.name}</strong><div style={{ fontSize: 10, color: 'rgba(226,232,240,.52)', margin: '4px 0 12px' }}>{serverLookup.is_public ? 'Servidor publico' : 'Servidor privado'} · {serverLookup.member_count || 0} membros</div><div className="lg-actions"><button className="lg-accept" onClick={onJoinServerLookup}>Entrar</button><button className="lg-reject" onClick={onDismissServerLookup}>Fechar</button></div></div>}
          <div className="lg-nav">
            <NavButton icon="chat" label="Conversas" active={!showAiChat && !activeGroup && !activeServer} onClick={onOpenConversations}/>
            <NavButton icon="plus" label="Adicionar amigo" onClick={onAddFriend}/>
            <NavButton icon="users" label="Novo grupo" onClick={() => setCreateMode('group')}/>
            <NavButton icon="building" label="Novo servidor" onClick={() => setCreateMode('server')}/>
            <NavButton icon="contact" label="Contactos" onClick={onOpenContacts}/>
            <NavButton icon="bell" label="Notificacoes" active={notificationsEnabled} onClick={onToggleNotifications} trailing={<span style={{ width: 6, height: 6, borderRadius: '50%', background: notificationsEnabled ? '#e2e8f0' : 'rgba(255,255,255,.18)' }}/>}/>
          </div>

          <div className="lg-section">GRUPOS · {groups.length}</div>
          {groups.map(group => <button type="button" className="lg-row" key={group.id} data-active={activeGroup?.id === group.id} onClick={() => onSelectGroup(group)}><span className="lg-mini">G</span><span className="lg-copy"><span className="lg-name">#{group.public_id} {group.name}</span><span className="lg-status">{group.participant_count} membros</span></span></button>)}

          <CommunitySection servers={servers} activeServer={activeServer} onSelectServer={openServer}/>

          {requests.length > 0 && <><div className="lg-section">PEDIDOS DE AMIZADE · {requests.length}</div>{requests.slice(0, showRequests ? requests.length : 3).map(request => <div className="lg-request" key={request.id}><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Avatar name={request.remetente} size={30}/><div style={{ minWidth: 0 }}><div style={{ fontSize: 11, fontWeight: 650 }}>{request.remetente}</div><div style={{ fontSize: 9, color: 'rgba(226,232,240,.42)', marginTop: 2 }}>{request.telefone}</div></div></div><div className="lg-actions" style={{ marginTop: 7 }}><button className="lg-accept" onClick={() => onAcceptRequest(request.id)}>Aceitar</button><button className="lg-reject" onClick={() => onRejectRequest(request.id)}>Recusar</button></div></div>)}{requests.length > 3 && <button type="button" onClick={onToggleRequests} style={{ width: '100%', border: 0, background: 'transparent', color: 'rgba(226,232,240,.5)', fontSize: 10, padding: '5px 0 8px', cursor: 'pointer' }}>Ver todos os pedidos</button>}</>}

          <div className="lg-section">CONVERSAS · {filteredFriends.length}</div>
          {filteredFriends.map(friend => <button type="button" className="lg-row" key={friend.id} data-active={!showAiChat && selFriend?.id === friend.id} onClick={() => onSelectFriend(friend)}><Avatar name={friend.username} online={friend.online}/><span className="lg-copy"><span className="lg-name">{friend.username}</span><span className="lg-status">{friend.canal_seguro ? 'Canal seguro' : friend.online ? 'Online' : 'Offline'}</span></span></button>)}
          {!filteredFriends.length && <div style={{ padding: '14px 10px', color: 'rgba(226,232,240,.4)', fontSize: 11 }}>Nenhuma conversa encontrada.</div>}

          <button type="button" className="lg-apk" onClick={onApkDownload} aria-disabled={!apkAvailable}><Icon name="download" size={16}/><span style={{ flex: 1, textAlign: 'left' }}>{apkAvailable ? 'Baixar para Android' : 'APK em preparacao'}</span><span style={{ fontSize: 8, color: 'rgba(226,232,240,.4)' }}>APK</span></button>
          <div className="lg-profile"><Avatar name={user?.username} online size={34}/><div className="lg-copy"><div className="lg-name">{user?.username}</div><div className="lg-status">Online</div></div><button type="button" className="lg-logout" aria-label="Terminar sessao" onClick={onLogout}><Icon name="logout" size={14}/></button></div>
        </div>
      </>}
      {createMode && <CreateCommunityModal mode={createMode} friends={friends} onClose={() => setCreateMode(null)} onSubmit={createMode === 'group' ? onCreateGroup : onCreateServer}/>}
    </aside>
  );
}

import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { getSidebarLayout } from '../utils/sidebar';

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };
  if (name === 'search') return <svg {...common}><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
  if (name === 'plus') return <svg {...common}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
  if (name === 'chat') return <svg {...common}><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="13" y2="13"/></svg>;
  if (name === 'bot') return <svg {...common}><rect x="4" y="7" width="16" height="13" rx="3"/><circle cx="12" cy="4" r="2"/><path d="M12 6v1M8 12h.01M16 12h.01M9 16h6"/></svg>;
  if (name === 'bell') return <svg {...common}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 20a2 2 0 0 1-3.4 0"/></svg>;
  if (name === 'download') return <svg {...common}><path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><path d="M5 21h14"/></svg>;
  if (name === 'logout') return <svg {...common}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;
  if (name === 'users') return <svg {...common}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/></svg>;
  if (name === 'pin') return <svg {...common}><path d="m16 3 5 5-4 2-3 5-2-2-5 5 5-5-2-2 5-3z"/></svg>;
  return <svg {...common}><circle cx="12" cy="12" r="9"/></svg>;
}

function SidebarAvatar({ name, online, size = 38, active = false }) {
  const gradients = [
    'linear-gradient(135deg,#ffffff,#bdbdbd)',
    'linear-gradient(135deg,#ededee,#a9a9ad)',
    'linear-gradient(135deg,#ffffff,#d0d0d2)',
  ];
  const background = gradients[(name || '?').charCodeAt(0) % gradients.length];
  return (
    <span style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <span style={{ width: size, height: size, borderRadius: '50%', background, color: '#08090b', display: 'grid', placeItems: 'center', fontWeight: 750, fontSize: size * 0.38, boxShadow: active ? '0 0 0 3px rgba(255,255,255,.24)' : 'inset 0 0 0 1px rgba(255,255,255,.28)' }}>
        {(name || '?').charAt(0).toUpperCase()}
      </span>
      {online !== undefined && <span style={{ position: 'absolute', right: -1, bottom: -1, width: 10, height: 10, borderRadius: '50%', background: online ? '#ffffff' : 'rgba(255,255,255,.3)', border: '2px solid #141418' }}/>} 
    </span>
  );
}

function RailButton({ icon, label, onClick, active = false, badge = 0, children }) {
  return (
    <button
      type="button"
      className="rail-button"
      data-tooltip={label}
      aria-label={label}
      onClick={onClick}
      style={{ background: active ? 'rgba(255,255,255,.15)' : 'transparent', color: active ? '#fff' : 'rgba(255,255,255,.62)' }}
    >
      {children || <Icon name={icon} size={20}/>} 
      {badge > 0 && <span style={{ position: 'absolute', top: 4, right: 4, minWidth: 15, height: 15, padding: '0 4px', borderRadius: 8, background: '#fff', color: '#08090b', fontSize: 9, fontWeight: 800, display: 'grid', placeItems: 'center' }}>{badge}</span>}
    </button>
  );
}

function NavItem({ icon, label, onClick, active = false, trailing }) {
  return (
    <button type="button" onClick={onClick} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 12, border: 'none', cursor: 'pointer', color: active ? '#fff' : 'rgba(255,255,255,.62)', background: active ? 'rgba(255,255,255,.14)' : 'transparent', boxShadow: active ? 'inset 0 1px rgba(255,255,255,.12)' : 'none', font: 'inherit', fontSize: 13, fontWeight: active ? 650 : 500, textAlign: 'left' }}>
      <Icon name={icon} size={18}/>
      <span style={{ flex: 1 }}>{label}</span>
      {trailing}
    </button>
  );
}

export default function MorphSidebar({
  isMobile,
  user,
  friends,
  requests,
  groups,
  activeGroup,
  showAiChat,
  selFriend,
  showRequests,
  notificationsEnabled,
  apkAvailable,
  onOpenConversations,
  onAddFriend,
  onOpenAi,
  onSelectFriend,
  onSelectGroup,
  onCreateGroup,
  onAddGroupMember,
  onRemoveGroupMember,
  onToggleRequests,
  onAcceptRequest,
  onRejectRequest,
  onToggleNotifications,
  onLogout,
  onApkDownload,
  onExpandedChange,
}) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [search, setSearch] = useState('');
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupParticipants, setGroupParticipants] = useState([]);
  const [showGroupMembers, setShowGroupMembers] = useState(false);
  const [showGroupInvites, setShowGroupInvites] = useState(false);
  const deferredSearch = useDeferredValue(search);
  const searchRef = useRef(null);
  const expanded = isMobile || hovered || pinned || searchFocused;
  useEffect(() => { onExpandedChange?.(expanded); }, [expanded, onExpandedChange]);
  const layout = getSidebarLayout(expanded, isMobile);
  const filteredFriends = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();
    if (!term) return friends;
    return friends.filter((friend) => friend.username.toLowerCase().includes(term));
  }, [friends, deferredSearch]);

  const focusSearch = () => {
    setPinned(true);
    requestAnimationFrame(() => searchRef.current?.focus());
  };

  useEffect(() => {
    setShowGroupMembers(false);
    setShowGroupInvites(false);
  }, [activeGroup?.id]);

  const submitGroup = async (event) => {
    event.preventDefault();
    const name = groupName.trim();
    if (!name) return;
    const created = await onCreateGroup(name, groupParticipants);
    if (created) {
      setGroupName('');
      setGroupParticipants([]);
      setShowGroupForm(false);
    }
  };

  const toggleParticipant = (friendId) => {
    setGroupParticipants(current => current.includes(friendId)
      ? current.filter(id => id !== friendId)
      : [...current, friendId]);
  };

  return (
    <aside
      className="morph-sidebar"
      data-expanded={expanded}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: layout.width,
        margin: layout.margin,
        borderRadius: layout.borderRadius,
        flexShrink: 0,
        height: isMobile ? '100%' : 'calc(100% - 24px)',
        display: 'flex',
        flexDirection: 'column',
        color: '#fff',
        background: 'linear-gradient(160deg, rgba(22,22,26,.68), rgba(8,8,10,.5))',
        border: '1px solid rgba(255,255,255,.14)',
        backdropFilter: 'blur(24px) saturate(135%)',
        WebkitBackdropFilter: 'blur(24px) saturate(135%)',
        boxShadow: '0 24px 70px rgba(0,0,0,.3), inset 0 1px rgba(255,255,255,.12)',
        position: 'relative',
        zIndex: 40,
      }}
    >
      <style>{`
        .morph-sidebar{transition:width .28s cubic-bezier(.22,.8,.22,1),margin .28s cubic-bezier(.22,.8,.22,1),border-radius .28s cubic-bezier(.22,.8,.22,1),box-shadow .28s ease;overflow:visible;will-change:width;contain:layout style;transform:translateZ(0)}
        .morph-sidebar::before{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(145deg,rgba(255,255,255,.09),transparent 32%);z-index:0}
        .morph-sidebar > *{position:relative;z-index:1}
        .sidebar-top{display:flex;align-items:center;gap:10px;padding:14px 12px}
        .brand-button{width:40;height:40;border-radius:13px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.1);color:#fff;display:grid;place-items:center;cursor:pointer;font-weight:800;font-size:18px;flex-shrink:0}
        .brand-copy{opacity:0;width:0;overflow:hidden;white-space:nowrap;transition:opacity .18s ease;font-size:14px;font-weight:750;letter-spacing:-.02em}
        .morph-sidebar[data-expanded="true"] .brand-copy{opacity:1;width:auto}
        .pin-button{margin-left:auto;width:30;height:30;border-radius:9px;border:0;background:transparent;color:rgba(255,255,255,.45);display:grid;place-items:center;cursor:pointer;opacity:0;transition:opacity .15s ease}
        .morph-sidebar[data-expanded="true"] .pin-button{opacity:1}
        .pin-button[data-pinned="true"]{color:#fff;background:rgba(255,255,255,.1)}
        .sidebar-body{flex:1;min-height:0;max-height:100%;overflow-y:auto;overflow-x:hidden;padding:0 10px 10px;scrollbar-width:thin;scrollbar-gutter:stable;scrollbar-color:rgba(255,255,255,.18) transparent;overscroll-behavior:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch}
        .sidebar-body::-webkit-scrollbar{width:5px}.sidebar-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.16);border-radius:4px}
        .search-shell{display:flex;align-items:center;gap:9px;padding:9px 11px;border-radius:12px;background:rgba(255,255,255,.065);border:1px solid rgba(255,255,255,.09);color:rgba(255,255,255,.42);margin:0 2px 12px}
        .search-shell:focus-within{border-color:rgba(255,255,255,.34);background:rgba(255,255,255,.09)}
        .search-shell input{width:100%;min-width:0;border:0;outline:0;background:transparent;color:#fff;font:inherit;font-size:12px}
        .search-shell input::placeholder{color:rgba(255,255,255,.36)}
        .nav-stack{display:flex;flex-direction:column;gap:3px}
        .section-label{padding:14px 10px 7px;font-size:10px;font-weight:650;color:rgba(255,255,255,.36);letter-spacing:.03em}
        .friend-row{width:100%;display:flex;align-items:center;gap:10px;padding:8px 10px;border:0;border-radius:12px;background:transparent;color:#fff;cursor:pointer;font:inherit;text-align:left;transition:background .15s ease}
        .friend-row:hover{background:rgba(255,255,255,.07)}
        .friend-row[data-active="true"]{background:rgba(255,255,255,.14);box-shadow:inset 0 1px rgba(255,255,255,.1)}
        .friend-copy{flex:1;min-width:0}
        .friend-name{font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .friend-status{margin-top:2px;font-size:10px;color:rgba(255,255,255,.38);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .request-card{padding:9px;border-radius:12px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.07);margin-bottom:6px}
        .request-actions{display:flex;gap:5px;margin-top:7px}
        .request-actions button{flex:1;border:0;border-radius:7px;padding:5px;font:inherit;font-size:10px;font-weight:650;cursor:pointer}
        .request-actions .accept{background:#fff;color:#08090b}.request-actions .reject{background:rgba(255,255,255,.08);color:rgba(255,255,255,.7)}
        .apk-button{width:100%;display:flex;align-items:center;gap:9px;padding:9px 11px;border-radius:11px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.09);color:#fff;text-decoration:none;font:inherit;font-size:11px;font-weight:600;margin:10px 2px 4px;opacity:.78}
        .apk-button:hover{background:rgba(255,255,255,.12);opacity:1}
        .profile-bar{display:flex;align-items:center;gap:9px;padding:11px 12px;border-top:1px solid rgba(255,255,255,.09);background:rgba(0,0,0,.12);flex-shrink:0}
        .profile-copy{flex:1;min-width:0}.profile-name{font-size:11px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.profile-state{font-size:9px;color:rgba(255,255,255,.4);margin-top:2px}
        .profile-action{width:28;height:28;border-radius:8px;border:0;background:rgba(255,255,255,.06);color:rgba(255,255,255,.62);display:grid;place-items:center;cursor:pointer;flex-shrink:0}
        .rail-stack{display:flex;flex-direction:column;align-items:center;gap:8px;padding:4px 10px 12px;overflow-y:auto;flex:1;min-height:0;max-height:100%;scrollbar-width:none;overscroll-behavior:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch}
        .rail-stack::-webkit-scrollbar{display:none}
        .rail-button{position:relative;width:44;height:44;border-radius:13px;border:1px solid transparent;display:grid;place-items:center;cursor:pointer;transition:background .15s ease,color .15s ease,transform .15s ease;flex-shrink:0}
        .rail-button:hover{background:rgba(255,255,255,.1)!important;color:#fff!important;transform:translateY(-1px)}
        .rail-button[data-tooltip]::after{content:attr(data-tooltip);position:absolute;left:calc(100% + 14px);top:50%;transform:translateY(-50%) translateX(-4px);padding:7px 10px;border-radius:8px;background:#fff;color:#08090b;font-size:11px;font-weight:650;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .15s ease,transform .15s ease;box-shadow:0 8px 24px rgba(0,0,0,.18);z-index:100}
        .rail-button[data-tooltip]:hover::after{opacity:1;transform:translateY(-50%) translateX(0)}
        .rail-divider{width:26;height:1px;background:rgba(255,255,255,.09);margin:5px 0}
        .rail-avatar{width:44;height:44;border:0;background:transparent;display:grid;place-items:center;cursor:pointer;border-radius:50%}
        .expanded-content{animation:sidebarReveal .18s ease both}
        @keyframes sidebarReveal{from{opacity:0;transform:translateX(-5px)}to{opacity:1;transform:none}}
        @media(max-width:1024px){.morph-sidebar{backdrop-filter:blur(18px) saturate(125%)!important;-webkit-backdrop-filter:blur(18px) saturate(125%)!important;box-shadow:0 18px 48px rgba(0,0,0,.24),inset 0 1px rgba(255,255,255,.1)!important}}
        @media(max-width:767px){.morph-sidebar{width:100%!important;margin:0!important;border-radius:0!important;height:100%!important;max-height:100dvh!important;backdrop-filter:blur(12px) saturate(120%)!important;-webkit-backdrop-filter:blur(12px) saturate(120%)!important}.sidebar-body{padding-bottom:calc(14px + env(safe-area-inset-bottom))!important}.rail-stack{padding-bottom:calc(14px + env(safe-area-inset-bottom))!important}.rail-button[data-tooltip]::after{display:none}.pin-button{display:none}}
        @media(hover:none){.rail-button:hover,.friend-row:hover{transform:none!important}}
        @media(prefers-reduced-motion:reduce){.morph-sidebar,.brand-copy,.rail-button,.rail-button::after{transition:none!important}.expanded-content{animation:none!important}}
      `}</style>

      <div className="sidebar-top">
        <button type="button" className="brand-button" aria-label={pinned ? 'Recolher menu' : 'Fixar menu'} onClick={() => setPinned((value) => !value)}>C</button>
        {expanded && <div className="brand-copy">ChatAAEE</div>}
        {expanded && <button type="button" className="pin-button" data-pinned={pinned} aria-label={pinned ? 'Desafixar menu' : 'Fixar menu'} onClick={() => setPinned((value) => !value)}><Icon name="pin" size={15}/></button>}
      </div>

      {expanded ? (
        <>
          <div className="sidebar-body expanded-content">
            <label className="search-shell">
              <Icon name="search" size={16}/>
              <input ref={searchRef} value={search} onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar conversa..." aria-label="Buscar conversa"/>
            </label>
            <div className="nav-stack">
              <NavItem icon="chat" label="Conversas" active={!showAiChat} onClick={onOpenConversations}/>
              <NavItem icon="plus" label="Adicionar amigo" onClick={onAddFriend}/>
              <NavItem icon="bot" label="Assistente AI" active={showAiChat} onClick={onOpenAi}/>
              <NavItem icon="bell" label="Notificações" active={notificationsEnabled} onClick={onToggleNotifications} trailing={<span style={{ width: 6, height: 6, borderRadius: '50%', background: notificationsEnabled ? '#fff' : 'rgba(255,255,255,.18)' }}/>}/>
            </div>

            <div className="section-label">Grupos · {groups.length}</div>
            <button type="button" className="friend-row" onClick={() => setShowGroupForm(value => !value)}>
              <span style={{ width:38, height:38, borderRadius:'50%', background:'rgba(255,255,255,.1)', border:'1px solid rgba(255,255,255,.14)', display:'grid', placeItems:'center', fontWeight:700, flexShrink:0 }}>+</span>
              <span className="friend-copy"><span className="friend-name" style={{ display:'block' }}>Novo grupo</span><span className="friend-status" style={{ display:'block' }}>Convide amigos da sua lista</span></span>
            </button>
            {showGroupForm && (
              <div className="request-card">
                <form onSubmit={submitGroup} style={{ display:'grid', gap:8 }}>
                  <input value={groupName} onChange={event => setGroupName(event.target.value)} placeholder="Nome do grupo" aria-label="Nome do grupo" required style={{ width:'100%', padding:'9px 10px', borderRadius:9, border:'1px solid rgba(255,255,255,.14)', background:'rgba(255,255,255,.08)', color:'#fff', font:'inherit', fontSize:12, outline:'none' }}/>
                  <div style={{ fontSize:10, color:'rgba(255,255,255,.45)' }}>Convidar amigos</div>
                  <div style={{ maxHeight:130, overflowY:'auto', display:'flex', flexDirection:'column', gap:4 }}>
                    {friends.map(friend => (
                      <label key={friend.id} style={{ display:'flex', alignItems:'center', gap:8, fontSize:11, color:'rgba(255,255,255,.72)', cursor:'pointer' }}>
                        <input type="checkbox" checked={groupParticipants.includes(friend.id)} onChange={() => toggleParticipant(friend.id)} style={{ accentColor:'#fff' }}/>
                        {friend.username}
                      </label>
                    ))}
                    {!friends.length && <div style={{ fontSize:10, color:'rgba(255,255,255,.36)' }}>Nenhum amigo disponivel.</div>}
                  </div>
                  <div className="request-actions"><button className="accept" type="submit">Criar</button><button className="reject" type="button" onClick={() => { setShowGroupForm(false); setGroupName(''); setGroupParticipants([]); }}>Cancelar</button></div>
                </form>
              </div>
            )}
            {groups.map(group => (
              <button type="button" className="friend-row" key={group.id} data-active={activeGroup?.id === group.id} onClick={() => onSelectGroup(group)}>
                <span style={{ width:38, height:38, borderRadius:'50%', background:'rgba(255,255,255,.1)', border:'1px solid rgba(255,255,255,.14)', display:'grid', placeItems:'center', fontWeight:750, flexShrink:0 }}>G</span>
                <span className="friend-copy"><span className="friend-name" style={{ display:'block' }}>{group.name}</span><span className="friend-status" style={{ display:'block' }}>{group.participant_count} membros</span></span>
              </button>
            ))}
            {activeGroup && (
              <div className="request-card">
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, marginBottom:6 }}><b style={{ fontSize:11 }}>{activeGroup.name}</b><span style={{ fontSize:9, color:'rgba(255,255,255,.4)' }}>{activeGroup.participant_count} membros</span></div>
                {activeGroup.is_admin && (
                  <div style={{ display:'flex', gap:5, marginBottom:6 }}>
                    <button type="button" onClick={() => { setShowGroupMembers(value => !value); setShowGroupInvites(false); }} style={{ flex:1, border:0, borderRadius:7, padding:6, font:'inherit', fontSize:10, fontWeight:650, background:'rgba(255,255,255,.1)', color:'#fff', cursor:'pointer' }}>Membros</button>
                    <button type="button" onClick={() => { setShowGroupInvites(value => !value); setShowGroupMembers(false); }} style={{ flex:1, border:0, borderRadius:7, padding:6, font:'inherit', fontSize:10, fontWeight:650, background:'rgba(255,255,255,.1)', color:'#fff', cursor:'pointer' }}>Adicionar amigo</button>
                  </div>
                )}
                {showGroupMembers && (activeGroup.participants || []).map(member => (
                  <div key={member.id} style={{ display:'flex', alignItems:'center', gap:8, padding:'5px 0', fontSize:11, color:'rgba(255,255,255,.72)' }}><span style={{ flex:1 }}>{member.username}</span>{activeGroup.is_admin && member.id !== activeGroup.owner.id && <button type="button" onClick={() => onRemoveGroupMember(member.id)} style={{ border:0, background:'transparent', color:'rgba(255,255,255,.45)', font:'inherit', fontSize:9, cursor:'pointer' }}>Remover</button>}</div>
                ))}
                {showGroupInvites && friends.filter(friend => !(activeGroup.participants || []).some(member => member.id === friend.id)).map(friend => (
                  <div key={friend.id} style={{ display:'flex', alignItems:'center', gap:8, padding:'5px 0', fontSize:11, color:'rgba(255,255,255,.72)' }}><span style={{ flex:1 }}>{friend.username}</span><button type="button" onClick={() => onAddGroupMember(friend.id)} style={{ border:0, background:'transparent', color:'#fff', font:'inherit', fontSize:9, fontWeight:700, cursor:'pointer' }}>Adicionar</button></div>
                ))}
                {showGroupInvites && !friends.some(friend => !(activeGroup.participants || []).some(member => member.id === friend.id)) && <div style={{ fontSize:10, color:'rgba(255,255,255,.36)', padding:'5px 0' }}>Nenhum amigo para adicionar.</div>}
              </div>
            )}

            {requests.length > 0 && (
              <>
                <div className="section-label">Pedidos de amizade · {requests.length}</div>
                {requests.slice(0, showRequests ? requests.length : 3).map((request) => (
                  <div className="request-card" key={request.id}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <SidebarAvatar name={request.remetente} size={30}/>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 11, fontWeight: 650, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{request.remetente}</div>
                        <div style={{ fontSize: 9, color: 'rgba(255,255,255,.38)', marginTop: 2 }}>{request.telefone}</div>
                      </div>
                    </div>
                    <div className="request-actions">
                      <button className="accept" onClick={() => onAcceptRequest(request.id)}>Aceitar</button>
                      <button className="reject" onClick={() => onRejectRequest(request.id)}>Recusar</button>
                    </div>
                  </div>
                ))}
                {requests.length > 3 && <button type="button" onClick={onToggleRequests} style={{ width: '100%', border: 0, background: 'transparent', color: 'rgba(255,255,255,.48)', fontSize: 10, padding: '5px 0 8px', cursor: 'pointer' }}>Ver todos os pedidos</button>}
              </>
            )}

            <div className="section-label">Conversas · {filteredFriends.length}</div>
            <button type="button" className="friend-row" data-active={showAiChat} onClick={onOpenAi}>
              <span style={{ width: 38, height: 38, borderRadius: '50%', background: '#fff', color: '#08090b', display: 'grid', placeItems: 'center', fontWeight: 750 }}>AI</span>
              <span className="friend-copy"><span className="friend-name" style={{ display: 'block' }}>Thunderbold AI</span><span className="friend-status" style={{ display: 'block' }}>Assistente inteligente</span></span>
            </button>
            {filteredFriends.map((friend) => (
              <button type="button" className="friend-row" key={friend.id} data-active={!showAiChat && selFriend?.id === friend.id} onClick={() => onSelectFriend(friend)}>
                <SidebarAvatar name={friend.username} online={friend.online} active={!showAiChat && selFriend?.id === friend.id}/>
                <span className="friend-copy"><span className="friend-name" style={{ display: 'block' }}>{friend.username}</span><span className="friend-status" style={{ display: 'block' }}>{friend.canal_seguro ? 'Canal seguro' : friend.online ? 'Online' : 'Offline'}</span></span>
              </button>
            ))}
            {filteredFriends.length === 0 && <div style={{ padding: '18px 10px', color: 'rgba(255,255,255,.36)', fontSize: 11, lineHeight: 1.6 }}>{search ? 'Nenhuma conversa encontrada.' : 'Nenhum contato ainda.'}</div>}

            <button type="button" className="apk-button" onClick={onApkDownload} aria-disabled={!apkAvailable}>
              <Icon name="download" size={16}/>
              <span style={{ flex: 1, textAlign: 'left' }}>{apkAvailable ? 'Baixar para Android' : 'APK em preparação'}</span>
              <span style={{ fontSize: 8, color: 'rgba(255,255,255,.36)' }}>APK</span>
            </button>
          </div>
          <div className="profile-bar">
            <SidebarAvatar name={user?.username} online size={34}/>
            <div className="profile-copy"><div className="profile-name">{user?.username}</div><div className="profile-state">Online</div></div>
            <button type="button" className="profile-action" aria-label="Notificações" onClick={onToggleNotifications}><Icon name="bell" size={15}/></button>
            <button type="button" className="profile-action" aria-label="Terminar sessão" onClick={onLogout}><Icon name="logout" size={15}/></button>
          </div>
        </>
      ) : (
        <>
          <div className="rail-stack">
            <RailButton icon="search" label="Buscar" onClick={focusSearch}/>
            <RailButton icon="plus" label="Adicionar amigo" onClick={onAddFriend}/>
            <div className="rail-divider"/>
            <RailButton icon="chat" label="Conversas" active={!showAiChat} badge={requests.length} onClick={onOpenConversations}/>
            <RailButton icon="users" label="Grupos" onClick={() => setPinned(true)}/>
            <RailButton icon="bot" label="Assistente AI" active={showAiChat} onClick={onOpenAi}/>
            <RailButton icon="bell" label="Notificações" active={notificationsEnabled} onClick={onToggleNotifications}/>
            <RailButton icon="download" label={apkAvailable ? 'Baixar APK' : 'APK em preparação'} onClick={onApkDownload}/>
            <div className="rail-divider"/>
            {friends.slice(0, 6).map((friend) => (
              <button type="button" className="rail-avatar" key={friend.id} data-tooltip={friend.username} aria-label={friend.username} onClick={() => onSelectFriend(friend)}>
                <SidebarAvatar name={friend.username} online={friend.online} size={38} active={!showAiChat && selFriend?.id === friend.id}/>
              </button>
            ))}
          </div>
          <div className="profile-bar" style={{ justifyContent: 'center', gap: 8 }}>
            <button type="button" className="rail-avatar" data-tooltip={user?.username} aria-label="Abrir perfil" onClick={() => setPinned(true)}><SidebarAvatar name={user?.username} online size={34}/></button>
            <button type="button" className="profile-action" aria-label="Terminar sessão" onClick={onLogout}><Icon name="logout" size={14}/></button>
          </div>
        </>
      )}
    </aside>
  );
}

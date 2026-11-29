import React, { useState } from 'react';

const inputStyle = { width: '100%', padding: '9px 10px', borderRadius: 9, border: '1px solid rgba(255,255,255,.14)', background: 'rgba(255,255,255,.08)', color: '#fff', font: 'inherit', fontSize: 12, outline: 'none' };

export default function CommunitySection({ servers, activeServer, channels, activeChannel, presence, onSelectServer, onSelectChannel, onCreateServer, onJoinServer }) {
  const [showServerForm, setShowServerForm] = useState(false);
  const [serverName, setServerName] = useState('');

  const submitServer = async (event) => {
    event.preventDefault();
    const name = serverName.trim();
    if (!name) return;
    const created = await onCreateServer(name);
    if (created) { setServerName(''); setShowServerForm(false); }
  };

  return (
    <>
      <div className="section-label">Comunidades · {servers.length}</div>
      <button type="button" className="friend-row" onClick={() => setShowServerForm(value => !value)}><span style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.14)', display: 'grid', placeItems: 'center', fontWeight: 700, flexShrink: 0 }}>+</span><span className="friend-copy"><span className="friend-name" style={{ display: 'block' }}>Novo servidor</span><span className="friend-status" style={{ display: 'block' }}>Crie uma comunidade</span></span></button>
      {showServerForm && <div className="request-card"><form onSubmit={submitServer} style={{ display: 'grid', gap: 8 }}><input value={serverName} onChange={event => setServerName(event.target.value)} placeholder="Nome do servidor" aria-label="Nome do servidor" required style={inputStyle}/><div className="request-actions"><button className="accept" type="submit">Criar</button><button className="reject" type="button" onClick={() => { setShowServerForm(false); setServerName(''); }}>Cancelar</button></div></form></div>}
      {servers.map(server => (
        <div key={server.id}>
          <button type="button" className="friend-row" data-active={activeServer?.id === server.id} onClick={() => onSelectServer(server)}><span style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.14)', display: 'grid', placeItems: 'center', fontWeight: 750, flexShrink: 0 }}>#</span><span className="friend-copy"><span className="friend-name" style={{ display: 'block' }}>#{server.public_id} {server.name}</span><span className="friend-status" style={{ display: 'block' }}>{server.member_count || 0} membros · {server.is_public ? 'publico' : 'privado'}</span></span></button>
          {!server.is_member && server.is_public && <button type="button" onClick={() => onJoinServer(server)} style={{ margin: '0 10px 6px 58px', border: 0, background: 'rgba(255,255,255,.1)', color: '#fff', borderRadius: 7, padding: '5px 10px', font: 'inherit', fontSize: 10, cursor: 'pointer' }}>Entrar</button>}
        </div>
      ))}
      {activeServer && <div style={{ margin: '4px 8px 8px 48px', paddingLeft: 10, borderLeft: '1px solid rgba(255,255,255,.12)' }}>{channels.map(channel => {
        const members = presence?.[channel.id] || [];
        return <div key={channel.id}><button type="button" className="friend-row" data-active={activeChannel?.id === channel.id} onClick={() => onSelectChannel(channel)}><span style={{ width: 24, textAlign: 'center', fontSize: 14 }}>{channel.kind === 'voice' ? '🔊' : channel.kind === 'video' ? '📹' : channel.kind === 'announcement' ? '📢' : '#'}</span><span className="friend-name">{channel.name}</span></button>{members.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '2px 8px 7px 30px' }}>{members.map(member => <span key={member.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 6px', borderRadius: 7, background: 'rgba(255,255,255,.08)', color: 'rgba(255,255,255,.72)', fontSize: 9 }}><span style={{ width: 16, height: 16, borderRadius: '50%', background: '#fff', color: '#08090b', display: 'grid', placeItems: 'center', fontSize: 8, fontWeight: 700 }}>{member.username.charAt(0).toUpperCase()}</span>{member.username}</span>)}</div>}</div>;
      })}</div>}
    </>
  );
}

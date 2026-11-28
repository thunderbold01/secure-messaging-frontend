import React, { useState } from 'react';

const inputStyle = { width: '100%', padding: '9px 10px', borderRadius: 9, border: '1px solid rgba(255,255,255,.14)', background: 'rgba(255,255,255,.08)', color: '#fff', font: 'inherit', fontSize: 12, outline: 'none' };

export default function CommunitySection({ servers, activeServer, channels, activeChannel, onSelectServer, onSelectChannel, onCreateServer, onJoinServer, onCreateChannel }) {
  const [showServerForm, setShowServerForm] = useState(false);
  const [serverName, setServerName] = useState('');
  const [showChannelForm, setShowChannelForm] = useState(false);
  const [channelName, setChannelName] = useState('');
  const [channelKind, setChannelKind] = useState('text');

  const submitServer = async (event) => {
    event.preventDefault();
    const name = serverName.trim();
    if (!name) return;
    const created = await onCreateServer(name);
    if (created) { setServerName(''); setShowServerForm(false); }
  };

  const submitChannel = async (event) => {
    event.preventDefault();
    const name = channelName.trim();
    if (!name || !activeServer) return;
    const created = await onCreateChannel(name, channelKind);
    if (created) { setChannelName(''); setChannelKind('text'); setShowChannelForm(false); }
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
      {activeServer && (
        <div style={{ margin: '4px 8px 8px 48px', paddingLeft: 10, borderLeft: '1px solid rgba(255,255,255,.12)' }}>
          {channels.map(channel => <button type="button" key={channel.id} className="friend-row" data-active={activeChannel?.id === channel.id} onClick={() => onSelectChannel(channel)}><span style={{ width: 24, textAlign: 'center', fontSize: 14 }}>{channel.kind === 'voice' ? '🔊' : channel.kind === 'video' ? '📹' : channel.kind === 'announcement' ? '📢' : '#'}</span><span className="friend-name">{channel.name}</span></button>)}
          {activeServer.can_manage && <><button type="button" onClick={() => setShowChannelForm(value => !value)} style={{ border: 0, background: 'transparent', color: 'rgba(255,255,255,.48)', font: 'inherit', fontSize: 10, padding: '7px 10px', cursor: 'pointer' }}>+ Novo canal</button>{showChannelForm && <form onSubmit={submitChannel} style={{ display: 'grid', gap: 7, padding: '4px 8px 8px' }}><input value={channelName} onChange={event => setChannelName(event.target.value)} placeholder="Nome do canal" aria-label="Nome do canal" required style={inputStyle}/><select value={channelKind} onChange={event => setChannelKind(event.target.value)} style={{ borderRadius: 8, border: '1px solid rgba(255,255,255,.14)', background: '#151519', color: '#fff', padding: 7, font: 'inherit', fontSize: 11 }}><option value="text">Texto</option><option value="voice">Voz</option><option value="video">Video</option><option value="announcement">Anuncios</option></select><button className="accept" type="submit" style={{ border: 0, borderRadius: 7, padding: 7, background: '#fff', color: '#08090b', font: 'inherit', fontSize: 10, fontWeight: 650, cursor: 'pointer' }}>Criar canal</button></form>}</>}
        </div>
      )}
    </>
  );
}

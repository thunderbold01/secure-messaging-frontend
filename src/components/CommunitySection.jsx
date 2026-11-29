import React from 'react';

export default function CommunitySection({ servers, activeServer, onSelectServer }) {
  return (
    <>
      <div className="section-label">COMUNIDADES · {servers.length}</div>
      {servers.map(server => <button type="button" key={server.id} className="friend-row" data-active={activeServer?.id === server.id} onClick={() => { if (server.is_member) onSelectServer(server); }} style={{ cursor: server.is_member ? 'pointer' : 'default', opacity: server.is_member ? 1 : .58 }}><span style={{ width: 38, height: 38, borderRadius: 12, background: 'linear-gradient(145deg,rgba(255,255,255,.14),rgba(255,255,255,.04))', border: '1px solid rgba(255,255,255,.1)', display: 'grid', placeItems: 'center', fontWeight: 750, flexShrink: 0 }}>#</span><span className="friend-copy"><span className="friend-name" style={{ display: 'block' }}>#{server.public_id} {server.name}</span><span className="friend-status" style={{ display: 'block' }}>{server.member_count || 0} membros · {server.is_public ? 'publico' : 'privado'}</span></span></button>)}
    </>
  );
}

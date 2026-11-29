import React, { useState } from 'react';

const inputStyle = { width: '100%', padding: '9px 10px', borderRadius: 9, border: '1px solid rgba(125,211,252,.2)', background: 'rgba(125,211,252,.08)', color: '#fff', font: 'inherit', fontSize: 12, outline: 'none' };

export default function CommunitySection({ servers, activeServer, onSelectServer, onCreateServer }) {
  const [showServerForm, setShowServerForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', category: '', is_public: true, entry_mode: 'free', language: 'pt', region: 'MZ', member_limit: 0 });
  const submitServer = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    const created = await onCreateServer({ ...form, name: form.name.trim() });
    if (created) { setForm({ name: '', description: '', category: '', is_public: true, entry_mode: 'free', language: 'pt', region: 'MZ', member_limit: 0 }); setShowServerForm(false); }
  };

  return (
    <>
      <div className="section-label">COMUNIDADES · {servers.length}</div>
      <button type="button" className="friend-row" onClick={() => setShowServerForm(value => !value)}><span style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(125,211,252,.12)', border: '1px solid rgba(125,211,252,.2)', display: 'grid', placeItems: 'center', fontWeight: 700, flexShrink: 0 }}>+</span><span className="friend-copy"><span className="friend-name" style={{ display: 'block' }}>Novo servidor</span><span className="friend-status" style={{ display: 'block' }}>Crie uma comunidade</span></span></button>
      {showServerForm && <div className="request-card"><form onSubmit={submitServer} style={{ display: 'grid', gap: 8 }}>
        <input value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="Nome do servidor" aria-label="Nome do servidor" required style={inputStyle}/>
        <textarea value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} placeholder="Descricao / objectivo" aria-label="Descricao do servidor" style={{ ...inputStyle, minHeight: 58, resize: 'vertical' }}/>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
          <input value={form.category} onChange={event => setForm({ ...form, category: event.target.value })} placeholder="Categoria" aria-label="Categoria do servidor" style={inputStyle}/>
          <input value={form.region} onChange={event => setForm({ ...form, region: event.target.value })} placeholder="Regiao" aria-label="Regiao do servidor" style={inputStyle}/>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
          <select value={form.is_public ? 'public' : 'private'} onChange={event => setForm({ ...form, is_public: event.target.value === 'public' })} aria-label="Visibilidade do servidor" style={inputStyle}><option value="public">Publico</option><option value="private">Privado</option></select>
          <select value={form.entry_mode} onChange={event => setForm({ ...form, entry_mode: event.target.value })} aria-label="Entrada no servidor" style={inputStyle}><option value="free">Entrada livre</option><option value="invite">Por convite</option><option value="approval">Aprovacao</option></select>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
          <input value={form.language} onChange={event => setForm({ ...form, language: event.target.value })} placeholder="Idioma" aria-label="Idioma do servidor" style={inputStyle}/>
          <input type="number" min="0" value={form.member_limit} onChange={event => setForm({ ...form, member_limit: event.target.value })} placeholder="Limite (0 = sem limite)" aria-label="Limite de membros" style={inputStyle}/>
        </div>
        <div className="request-actions"><button className="accept" type="submit">Criar servidor</button><button className="reject" type="button" onClick={() => setShowServerForm(false)}>Cancelar</button></div>
      </form></div>}
      {servers.map(server => <button type="button" key={server.id} className="friend-row" data-active={activeServer?.id === server.id} onClick={() => { if (server.is_member) onSelectServer(server); }} style={{ cursor: server.is_member ? 'pointer' : 'default', opacity: server.is_member ? 1 : .62 }}><span style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(125,211,252,.12)', border: '1px solid rgba(125,211,252,.2)', display: 'grid', placeItems: 'center', fontWeight: 750, flexShrink: 0 }}>#</span><span className="friend-copy"><span className="friend-name" style={{ display: 'block' }}>#{server.public_id} {server.name}</span><span className="friend-status" style={{ display: 'block' }}>{server.member_count || 0} membros · {server.is_public ? 'publico' : 'privado'}</span></span></button>)}
    </>
  );
}

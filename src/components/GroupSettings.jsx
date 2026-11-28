import React, { useState } from 'react';

function Icon({ name, size = 18 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' };
  if (name === 'settings') return <svg {...common}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>;
  return <svg {...common}><path d="M18 6 6 18M6 6l12 12"/></svg>;
}

export default function GroupSettings({ group, friends, onAddMember, onRemoveMember }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('members');
  if (!group?.is_admin) return null;
  const members = group.participants || [];
  const available = friends.filter(friend => !members.some(member => member.id === friend.id));
  return (
    <div style={{ position: 'relative' }}>
      <button type="button" onClick={() => setOpen(value => !value)} aria-label="Configuracoes do grupo" title="Configuracoes do grupo" style={{ width: 32, height: 32, borderRadius: '50%', background: 'transparent', border: 'none', cursor: 'pointer', color: '#08090b', display: 'grid', placeItems: 'center' }}><Icon name="settings"/></button>
      {open && (
        <div className="glass-panel" style={{ position: 'absolute', top: 40, right: 0, width: 320, maxWidth: 'calc(100vw - 32px)', maxHeight: 420, overflowY: 'auto', background: 'rgba(255,255,255,.96)', borderRadius: 14, boxShadow: '0 18px 50px rgba(8,9,11,.2)', border: '1px solid rgba(8,9,11,.12)', padding: 14, zIndex: 120, color: '#08090b' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}><strong style={{ flex: 1, fontSize: 13 }}>#{group.public_id} {group.name}</strong><button type="button" onClick={() => setOpen(false)} aria-label="Fechar configuracoes" style={{ border: 0, background: 'transparent', cursor: 'pointer', color: 'rgba(8,9,11,.5)', display: 'grid', placeItems: 'center' }}><Icon name="close" size={16}/></button></div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}><button type="button" onClick={() => setMode('members')} style={{ flex: 1, padding: 8, borderRadius: 9, border: 0, background: mode === 'members' ? '#08090b' : 'rgba(8,9,11,.06)', color: mode === 'members' ? '#fff' : '#08090b', font: 'inherit', fontSize: 11, fontWeight: 650, cursor: 'pointer' }}>Membros</button><button type="button" onClick={() => setMode('invites')} style={{ flex: 1, padding: 8, borderRadius: 9, border: 0, background: mode === 'invites' ? '#08090b' : 'rgba(8,9,11,.06)', color: mode === 'invites' ? '#fff' : '#08090b', font: 'inherit', fontSize: 11, fontWeight: 650, cursor: 'pointer' }}>Adicionar amigo</button></div>
          {mode === 'members' ? members.map(member => <div key={member.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 4px', fontSize: 12, borderBottom: '1px solid rgba(8,9,11,.06)' }}><span style={{ flex: 1 }}>{member.username}</span>{member.id !== group.owner.id && <button type="button" onClick={() => onRemoveMember(member.id)} style={{ border: 0, background: 'transparent', color: '#b91c1c', font: 'inherit', fontSize: 10, cursor: 'pointer' }}>Remover</button>}</div>) : available.map(friend => <div key={friend.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 4px', fontSize: 12, borderBottom: '1px solid rgba(8,9,11,.06)' }}><span style={{ flex: 1 }}>{friend.username}</span><button type="button" onClick={() => onAddMember(friend.id)} style={{ border: 0, background: '#08090b', color: '#fff', borderRadius: 7, padding: '5px 9px', font: 'inherit', fontSize: 10, cursor: 'pointer' }}>Adicionar</button></div>)}
          {mode === 'invites' && !available.length && <div style={{ padding: 16, textAlign: 'center', fontSize: 11, color: 'rgba(8,9,11,.5)' }}>Nenhum amigo para adicionar.</div>}
        </div>
      )}
    </div>
  );
}

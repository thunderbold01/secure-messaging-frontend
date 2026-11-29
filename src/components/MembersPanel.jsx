import React, { useMemo, useState } from 'react';

function Icon({ name, size = 16 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
  if (name === 'close') return <svg {...common}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
  if (name === 'up') return <svg {...common}><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>;
  if (name === 'down') return <svg {...common}><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>;
  if (name === 'logout') return <svg {...common}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;
  return <svg {...common}><circle cx="12" cy="12" r="9"/></svg>;
}

export default function MembersPanel({ server, group, onUpdateRole, onRemoveMember, onPromote, onDemote, onLeave, onClose }) {
  const [tab, setTab] = useState('members');
  const [search, setSearch] = useState('');
  const entity = group || server;
  const members = entity?.members || entity?.participants || [];
  const roles = entity?.roles || [];
  const invites = entity?.invitations || entity?.invites || [];
  const bans = entity?.bans || [];
  const canManage = Boolean(entity?.is_admin || entity?.can_manage);
  const filtered = useMemo(() => members.filter(member => member.username.toLowerCase().includes(search.toLowerCase())), [members, search]);
  const admins = filtered.filter(member => member.role === 'owner' || member.role === 'admin');
  const regular = filtered.filter(member => member.role !== 'owner' && member.role !== 'admin');
  const roleLabel = role => ({ owner: 'Proprietario', admin: 'Administrador', moderator: 'Moderador', member: 'Membro' }[role] || role);
  const promote = member => group ? onPromote?.(member.id) : onUpdateRole?.(member.id, 'admin', { custom_role_id: member.custom_role_id });
  const demote = member => group ? onDemote?.(member.id) : onUpdateRole?.(member.id, 'member', { custom_role_id: member.custom_role_id });
  const row = member => <div className="ref-member-item" key={member.id}>
    <div className="ref-member-avatar">{member.username.charAt(0).toUpperCase()}<span className="ref-member-status" style={{ background: member.role === 'owner' ? 'var(--accent-blue)' : 'var(--accent-green)' }}/></div>
    <div className="ref-member-info"><div className="ref-member-name">{member.username}</div><div className="ref-member-role" style={{ color: member.role === 'admin' || member.role === 'owner' ? 'var(--accent-blue)' : undefined }}>{roleLabel(member.role)}</div></div>
    {canManage && member.role !== 'owner' && <div className="ref-member-actions"><button type="button" className="ref-member-action-btn" title={member.role === 'admin' ? 'Rebaixar' : 'Promover'} onClick={() => member.role === 'admin' ? demote(member) : promote(member)}><Icon name={member.role === 'admin' ? 'down' : 'up'} size={13}/></button><button type="button" className="ref-member-action-btn danger" title="Remover" onClick={() => onRemoveMember?.(member.id)}><Icon name="close" size={13}/></button></div>}
  </div>;

  return <aside className="ref-members-panel" aria-label="Membros da comunidade">
    <div className="ref-members-header"><h3>Membros</h3><button type="button" className="ref-header-btn" title="Fechar" onClick={onClose}><Icon name="close" size={14}/></button></div>
    <div className="ref-tabs" role="tablist">{['members', 'roles', 'invites', 'bans'].map((value, index) => <button type="button" role="tab" aria-selected={tab === value} className={`ref-tab ${tab === value ? 'active' : ''}`} key={value} onClick={() => setTab(value)}>{['Membros', 'Cargos', 'Convites', 'Banidos'][index]}</button>)}</div>
    {tab === 'members' && <div className="ref-members-search"><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Pesquisar membro..." aria-label="Pesquisar membro"/></div>}
    <div className="ref-members-list">
      {tab === 'members' && <><div className="ref-member-group-title">Proprietario / Administradores — {admins.length}</div>{admins.map(row)}<div className="ref-member-group-title">Membros — {regular.length}</div>{regular.map(row)}{!filtered.length && <div className="ref-empty">Nenhum membro encontrado.</div>}</>}
      {tab === 'roles' && <><div className="ref-member-group-title">Cargos — {roles.length}</div>{roles.map(role => <div className="ref-member-item" key={role.id}><div className="ref-member-avatar" style={{ background: role.color }}>{role.name.charAt(0).toUpperCase()}</div><div className="ref-member-info"><div className="ref-member-name">{role.name}</div><div className="ref-member-role">{role.permissions.length} permissoes</div></div></div>)}{!roles.length && <div className="ref-empty">Nenhum cargo personalizado.</div>}</>}
      {tab === 'invites' && <><div className="ref-member-group-title">Convites — {invites.length}</div>{invites.map(invite => <div className="ref-member-item" key={invite.code}><div className="ref-member-info"><div className="ref-member-name" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: '.68rem' }}>{invite.code}</div><div className="ref-member-role">{invite.uses}/{invite.max_uses || '∞'} usos {invite.revoked ? '· revogado' : ''}</div></div><button type="button" className="ref-btn ref-btn-ghost" onClick={() => navigator.clipboard?.writeText(invite.code)}>Copiar</button></div>)}{!invites.length && <div className="ref-empty">Nenhum convite criado.</div>}</>}
      {tab === 'bans' && <><div className="ref-member-group-title">Banidos — {bans.length}</div>{bans.map(ban => <div className="ref-member-item" key={ban.user.id}><div className="ref-member-avatar" style={{ background: 'var(--accent-red)' }}>{ban.user.username.charAt(0).toUpperCase()}</div><div className="ref-member-info"><div className="ref-member-name">{ban.user.username}</div><div className="ref-member-role">{ban.reason || 'Sem motivo'}</div></div></div>)}{!bans.length && <div className="ref-empty">Nenhum utilizador banido.</div>}</>}
    </div>
    <div className="ref-members-footer"><button type="button" className="ref-btn ref-btn-danger ref-full-btn" onClick={onLeave}><Icon name="logout" size={14}/> Sair do {group ? 'grupo' : 'servidor'}</button></div>
  </aside>;
}

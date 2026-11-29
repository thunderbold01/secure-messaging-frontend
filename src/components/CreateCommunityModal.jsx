import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { LANGUAGE_OPTIONS, REGION_OPTIONS, DEFAULT_LANGUAGE, DEFAULT_REGION } from '../utils/languages';

export default function CreateCommunityModal({ mode, friends = [], onClose, onSubmit }) {
  const isServer = mode === 'server';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '', description: '', icon_base64: '', banner_base64: '', category: '', rules: '',
    group_type: 'normal', is_private: true, is_public: true, entry_mode: isServer ? 'free' : 'invite',
    language: DEFAULT_LANGUAGE, region: DEFAULT_REGION, member_limit: 0, history_visible: true,
    notification_mode: 'mentions', participants: [],
  });
  useEffect(() => { setForm(current => ({ ...current, entry_mode: isServer ? 'free' : 'invite' })); }, [isServer]);
  useEffect(() => { const onKey = event => { if (event.key === 'Escape') onClose(); }; window.addEventListener('keydown', onKey); window.__chataaeeModalOpen = true; return () => { window.removeEventListener('keydown', onKey); window.__chataaeeModalOpen = false; }; }, [onClose]);
  const update = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const readImage = file => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1] || ''); reader.onerror = reject; reader.readAsDataURL(file); });
  const submit = async event => {
    event.preventDefault();
    if (!form.name.trim()) return;
    setBusy(true); setError('');
    try {
      const payload = { ...form, name: form.name.trim() };
      if (!isServer) { delete payload.category; delete payload.rules; delete payload.is_public; delete payload.banner_base64; }
      else { delete payload.group_type; delete payload.history_visible; delete payload.notification_mode; delete payload.participants; }
      const created = await onSubmit(payload);
      if (created) onClose();
    } catch (requestError) { setError(requestError.response?.data?.error || requestError.message || 'Nao foi possivel criar.'); }
    finally { setBusy(false); }
  };

  return createPortal(<div className="ref-modal-overlay" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="ref-modal" role="dialog" aria-modal="true" aria-labelledby="create-community-title">
      <div className="ref-modal-header"><div className="ref-channel-header-icon">{isServer ? '#' : 'G'}</div><div><h2 id="create-community-title">{isServer ? 'Novo servidor' : 'Novo grupo'}</h2><div className="ref-modal-subtitle">Configure a comunidade com a identidade visual do ChatAAEE.</div></div><button type="button" className="ref-modal-close" onClick={onClose} aria-label="Fechar">×</button></div>
      {error && <div style={{ padding: '12px 24px 0' }}><div className="ref-error" role="alert">{error}</div></div>}
      <form onSubmit={submit}>
        <div className="ref-modal-body"><div className="ref-form-grid">
          <div className="ref-form-row"><label className="ref-form-label">Nome<input autoFocus required maxLength={120} className="ref-form-control" value={form.name} onChange={event => update('name', event.target.value)} placeholder={isServer ? 'Nome da comunidade' : 'Nome do grupo'}/></label><label className="ref-form-label">{isServer ? 'Categoria' : 'Tipo'}{isServer ? <input className="ref-form-control" value={form.category} onChange={event => update('category', event.target.value)} placeholder="Educacao, Tecnologia..."/> : <select className="ref-form-control" value={form.group_type} onChange={event => update('group_type', event.target.value)}><option value="normal">Grupo normal</option><option value="announcement">Grupo de anuncios</option><option value="private">Grupo privado</option><option value="temporary">Grupo temporario</option></select>}</label></div>
          <label className="ref-form-label">Descricao<textarea required maxLength={3000} className="ref-form-control" value={form.description} onChange={event => update('description', event.target.value)} placeholder={isServer ? 'Objectivo e finalidade do servidor' : 'Finalidade do grupo'}/></label>
          <div className="ref-form-row"><label className="ref-form-label">Privacidade<select className="ref-form-control" value={isServer ? (form.is_public ? 'public' : 'private') : (form.is_private ? 'private' : 'public')} onChange={event => isServer ? update('is_public', event.target.value === 'public') : update('is_private', event.target.value === 'private')}><option value="public">Publico</option><option value="private">Privado</option></select></label><label className="ref-form-label">Entrada<select className="ref-form-control" value={form.entry_mode} onChange={event => update('entry_mode', event.target.value)}>{isServer && <option value="free">Livre</option>}<option value="invite">Por convite</option><option value="approval">Aprovacao do administrador</option></select></label></div>
          <div className="ref-form-row"><label className="ref-form-label">Idioma<select className="ref-form-control" value={form.language} onChange={event => update('language', event.target.value)}><option value="pt">Portugues</option>{LANGUAGE_OPTIONS.filter(item => item.value !== 'pt').map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label className="ref-form-label">Localizacao<select className="ref-form-control" value={form.region} onChange={event => update('region', event.target.value)}><option value="MZ">Mocambique</option>{REGION_OPTIONS.filter(item => item.value !== 'MZ').map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label></div>
          <div className="ref-form-row"><label className="ref-form-label">Limite de membros<input type="number" min="0" className="ref-form-control" value={form.member_limit} onChange={event => update('member_limit', event.target.value)} placeholder="0 = ilimitado"/></label><label className="ref-form-label">{isServer ? 'Logotipo' : 'Fotografia'}<input type="file" accept="image/*" className="ref-form-control" onChange={async event => { const file = event.target.files[0]; if (file) update('icon_base64', await readImage(file)); }}/></label></div>
          {isServer ? <><label className="ref-form-label">Regras de utilizacao<textarea className="ref-form-control" value={form.rules} onChange={event => update('rules', event.target.value)} placeholder="Regras, conduta e seguranca da comunidade"/></label><label className="ref-form-label">Banner<input type="file" accept="image/*" className="ref-form-control" onChange={async event => { const file = event.target.files[0]; if (file) update('banner_base64', await readImage(file)); }}/></label></> : <><div className="ref-form-row"><label className="ref-form-label">Historico<select className="ref-form-control" value={form.history_visible ? 'visible' : 'hidden'} onChange={event => update('history_visible', event.target.value === 'visible')}><option value="visible">Visivel para novos membros</option><option value="hidden">Ocultar mensagens anteriores</option></select></label><label className="ref-form-label">Notificacoes<select className="ref-form-control" value={form.notification_mode} onChange={event => update('notification_mode', event.target.value)}><option value="all">Todas</option><option value="mentions">Mencoes</option><option value="none">Nenhuma</option></select></label></div><div className="ref-form-label">Administradores e participantes<div className="ref-check-grid">{friends.map(friend => <label key={friend.id} className="ref-check"><input type="checkbox" checked={form.participants.includes(friend.id)} onChange={event => update('participants', event.target.checked ? [...form.participants, friend.id] : form.participants.filter(id => id !== friend.id))}/>{friend.username}</label>)}{!friends.length && <span className="ref-muted">Nenhum amigo disponivel.</span>}</div></div></>}
        </div></div>
        <div className="ref-modal-footer"><button type="button" className="ref-btn ref-btn-secondary" onClick={onClose}>Cancelar</button><button type="submit" disabled={busy} className="ref-btn ref-btn-primary">{busy ? 'A criar…' : isServer ? 'Criar servidor' : 'Criar grupo'}</button></div>
      </form>
    </div>
  </div>, document.body);
}

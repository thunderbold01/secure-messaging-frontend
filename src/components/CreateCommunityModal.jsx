import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { LANGUAGE_OPTIONS, REGION_OPTIONS, DEFAULT_LANGUAGE, DEFAULT_REGION } from '../utils/languages';

const control = {
  width: '100%', padding: '11px 12px', borderRadius: 12, border: '1px solid rgba(255,255,255,.16)',
  background: 'linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,.04))', color: '#f8fafc',
  font: 'inherit', fontSize: 13, outline: 'none', boxShadow: 'inset 0 1px rgba(255,255,255,.08)',
};
const label = { display: 'grid', gap: 7, fontSize: 11, fontWeight: 600, color: 'rgba(226,232,240,.78)' };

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

  useEffect(() => {
    setForm(current => ({ ...current, entry_mode: isServer ? 'free' : 'invite' }));
  }, [isServer]);

  useEffect(() => {
    const onKey = event => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const update = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const readImage = file => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const submit = async event => {
    event.preventDefault();
    if (!form.name.trim()) return;
    setBusy(true); setError('');
    try {
      const payload = { ...form, name: form.name.trim() };
      if (!isServer) {
        delete payload.category;
        delete payload.rules;
        delete payload.is_public;
        delete payload.banner_base64;
      } else {
        delete payload.group_type;
        delete payload.history_visible;
        delete payload.notification_mode;
        delete payload.participants;
      }
      const created = await onSubmit(payload);
      if (created) onClose();
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.message || 'Nao foi possivel criar.');
    } finally { setBusy(false); }
  };

  return createPortal(
    <div role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }} style={{ position: 'fixed', inset: 0, zIndex: 9000, display: 'grid', placeItems: 'center', padding: 18, background: 'rgba(2,8,20,.66)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' }}>
      <div role="dialog" aria-modal="true" aria-labelledby="create-community-title" style={{ width: 'min(720px,100%)', maxHeight: 'calc(100dvh - 36px)', overflowY: 'auto', borderRadius: 26, padding: 24, color: '#f8fafc', background: 'linear-gradient(145deg,rgba(19,38,64,.98),rgba(7,20,38,.98))', border: '1px solid rgba(255,255,255,.18)', boxShadow: 'inset 0 1px rgba(255,255,255,.16), inset 0 -1px rgba(255,255,255,.04), 0 35px 90px rgba(0,0,0,.5)', fontFamily: '"Segoe UI Variable","Segoe UI",system-ui,sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div style={{ width: 44, height: 44, borderRadius: 14, display: 'grid', placeItems: 'center', fontSize: 20, background: 'linear-gradient(145deg,rgba(255,255,255,.16),rgba(255,255,255,.05))', border: '1px solid rgba(255,255,255,.14)', boxShadow: 'inset 0 1px rgba(255,255,255,.18)' }}>{isServer ? '#' : 'G'}</div>
          <div style={{ flex: 1 }}><h2 id="create-community-title" style={{ margin: 0, fontSize: 20, letterSpacing: '-.02em' }}>{isServer ? 'Novo servidor' : 'Novo grupo'}</h2><div style={{ marginTop: 4, fontSize: 11, color: 'rgba(226,232,240,.58)' }}>Configure a comunidade com a mesma identidade visual do ChatAAEE.</div></div>
          <button type="button" onClick={onClose} aria-label="Fechar" style={{ width: 34, height: 34, borderRadius: 10, border: '1px solid rgba(255,255,255,.12)', background: 'rgba(255,255,255,.06)', color: '#e2e8f0', cursor: 'pointer', fontSize: 18 }}>×</button>
        </div>
        {error && <div role="alert" style={{ marginBottom: 14, padding: 11, borderRadius: 10, background: 'rgba(239,68,68,.12)', border: '1px solid rgba(239,68,68,.25)', color: '#fecaca', fontSize: 12 }}>{error}</div>}
        <form onSubmit={submit} style={{ display: 'grid', gap: 15 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 13 }}>
            <label style={label}>Nome<input autoFocus required maxLength={120} value={form.name} onChange={event => update('name', event.target.value)} placeholder={isServer ? 'Nome da comunidade' : 'Nome do grupo'} style={control}/></label>
            <label style={label}>{isServer ? 'Categoria' : 'Tipo'}{isServer ? <input value={form.category} onChange={event => update('category', event.target.value)} placeholder="Educação, Tecnologia..." style={control}/> : <select value={form.group_type} onChange={event => update('group_type', event.target.value)} style={control}><option value="normal">Grupo normal</option><option value="announcement">Grupo de anúncios</option><option value="private">Grupo privado</option><option value="temporary">Grupo temporário</option></select>}</label>
          </div>
          <label style={label}>Descrição<textarea required maxLength={3000} value={form.description} onChange={event => update('description', event.target.value)} placeholder={isServer ? 'Objectivo e finalidade do servidor' : 'Finalidade do grupo'} style={{ ...control, minHeight: 82, resize: 'vertical' }}/></label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 13 }}>
            <label style={label}>Privacidade<select value={isServer ? (form.is_public ? 'public' : 'private') : (form.is_private ? 'private' : 'public')} onChange={event => isServer ? update('is_public', event.target.value === 'public') : update('is_private', event.target.value === 'private')} style={control}><option value="public">Público</option><option value="private">Privado</option></select></label>
            <label style={label}>Entrada<select value={form.entry_mode} onChange={event => update('entry_mode', event.target.value)} style={control}>{isServer && <option value="free">Livre</option>}<option value="invite">Por convite</option><option value="approval">Aprovação do administrador</option></select></label>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 13 }}>
            <label style={label}>Idioma<select value={form.language} onChange={event => update('language', event.target.value)} style={control}><option value="pt">Português</option>{LANGUAGE_OPTIONS.filter(item => item.value !== 'pt').map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
            <label style={label}>Localização<select value={form.region} onChange={event => update('region', event.target.value)} style={control}><option value="MZ">Moçambique</option>{REGION_OPTIONS.filter(item => item.value !== 'MZ').map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 13 }}>
            <label style={label}>Limite de membros<input type="number" min="0" value={form.member_limit} onChange={event => update('member_limit', event.target.value)} placeholder="0 = ilimitado" style={control}/></label>
            <label style={label}>{isServer ? 'Logótipo' : 'Fotografia'}<input type="file" accept="image/*" onChange={async event => { const file = event.target.files[0]; if (file) update('icon_base64', await readImage(file)); }} style={{ ...control, padding: 9 }}/></label>
          </div>
          {isServer ? <>
            <label style={label}>Regras de utilização<textarea value={form.rules} onChange={event => update('rules', event.target.value)} placeholder="Regras, conduta e segurança da comunidade" style={{ ...control, minHeight: 76, resize: 'vertical' }}/></label>
            <label style={label}>Banner<input type="file" accept="image/*" onChange={async event => { const file = event.target.files[0]; if (file) update('banner_base64', await readImage(file)); }} style={{ ...control, padding: 9 }}/></label>
          </> : <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 13 }}>
              <label style={label}>Histórico<select value={form.history_visible ? 'visible' : 'hidden'} onChange={event => update('history_visible', event.target.value === 'visible')} style={control}><option value="visible">Visível para novos membros</option><option value="hidden">Ocultar mensagens anteriores</option></select></label>
              <label style={label}>Notificações<select value={form.notification_mode} onChange={event => update('notification_mode', event.target.value)} style={control}><option value="all">Todas</option><option value="mentions">Menções</option><option value="none">Nenhuma</option></select></label>
            </div>
            <div style={label}>Administradores e participantes<div style={{ maxHeight: 150, overflowY: 'auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, padding: 10, borderRadius: 12, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.1)' }}>{friends.map(friend => <label key={friend.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#e2e8f0' }}><input type="checkbox" checked={form.participants.includes(friend.id)} onChange={event => update('participants', event.target.checked ? [...form.participants, friend.id] : form.participants.filter(id => id !== friend.id))}/>{friend.username}</label>)}{!friends.length && <span style={{ fontSize: 11, color: 'rgba(226,232,240,.5)' }}>Nenhum amigo disponível.</span>}</div></div>
          </>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 9, marginTop: 4 }}>
            <button type="button" onClick={onClose} style={{ padding: '11px 18px', borderRadius: 12, border: '1px solid rgba(255,255,255,.14)', background: 'rgba(255,255,255,.05)', color: '#e2e8f0', font: 'inherit', fontWeight: 600, cursor: 'pointer' }}>Cancelar</button>
            <button type="submit" disabled={busy} style={{ padding: '11px 22px', borderRadius: 12, border: '1px solid rgba(255,255,255,.2)', background: 'linear-gradient(180deg,#e2e8f0,#cbd5e1)', color: '#071426', font: 'inherit', fontWeight: 750, cursor: busy ? 'wait' : 'pointer', boxShadow: 'inset 0 1px rgba(255,255,255,.8), 0 8px 20px rgba(0,0,0,.22)' }}>{busy ? 'A criar…' : isServer ? 'Criar servidor' : 'Criar grupo'}</button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

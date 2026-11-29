import React, { useEffect, useState } from 'react';
import { checkAppUpdate, installAppUpdate } from '../services/appUpdate';

export default function UpdateBanner() {
  const [update, setUpdate] = useState(null);
  const [installing, setInstalling] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    checkAppUpdate().then(info => {
      if (!active || !info) return;
      if (localStorage.getItem('chataaee_update_dismissed') !== String(info.versionCode)) setUpdate(info);
    });
    return () => { active = false; };
  }, []);

  if (!update) return null;
  const install = async () => {
    setInstalling(true);
    setError('');
    try { await installAppUpdate(update.url); }
    catch (err) { setError(err.message || 'Nao foi possivel iniciar a atualizacao.'); setInstalling(false); }
  };
  const dismiss = () => {
    localStorage.setItem('chataaee_update_dismissed', String(update.versionCode));
    setUpdate(null);
  };

  return (
    <div style={{ position: 'fixed', left: 18, right: 18, bottom: 'max(18px, env(safe-area-inset-bottom))', zIndex: 9000, maxWidth: 520, margin: '0 auto', padding: '12px 14px', borderRadius: 14, background: 'rgba(255,255,255,.97)', border: '1px solid rgba(8,9,11,.14)', boxShadow: '0 18px 50px rgba(0,0,0,.22)', color: '#08090b', display: 'flex', alignItems: 'center', gap: 10, fontFamily: '"Segoe UI Variable", "Segoe UI", system-ui, sans-serif' }}>
      <div style={{ flex: 1, minWidth: 0 }}><strong style={{ fontSize: 12 }}>Atualizacao disponivel · {update.versionName || update.versionCode}</strong><div style={{ fontSize: 10, color: 'rgba(8,9,11,.5)', marginTop: 2 }}>{error || 'O ChatAAEE pode ser atualizado aqui dentro.'}</div></div>
      <button onClick={dismiss} style={{ border: 0, background: 'transparent', color: 'rgba(8,9,11,.5)', font: 'inherit', fontSize: 10, cursor: 'pointer' }}>Depois</button>
      <button onClick={install} disabled={installing} style={{ border: 0, borderRadius: 9, padding: '8px 11px', background: '#08090b', color: '#fff', font: 'inherit', fontSize: 10, fontWeight: 650, cursor: installing ? 'wait' : 'pointer', opacity: installing ? .6 : 1 }}>{installing ? 'A preparar...' : 'Atualizar'}</button>
    </div>
  );
}

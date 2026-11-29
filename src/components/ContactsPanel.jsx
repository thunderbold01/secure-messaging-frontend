import React, { useCallback, useEffect, useState } from 'react';
import { contactService } from '../services/api';

export default function ContactsPanel({ onRequestFriend }) {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [requesting, setRequesting] = useState(null);

  const sync = useCallback(async () => {
    const plugin = window.Capacitor?.Plugins?.ContactsPlugin;
    if (!plugin?.read) {
      setError('A leitura de contactos esta disponivel na aplicacao Android.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const list = await plugin.read();
      const response = await contactService.sync(list);
      setContacts(response.data.contatos || []);
    } catch (err) {
      setError(err.response?.data?.erro || err.message || 'Nao foi possivel sincronizar os contactos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { sync(); }, [sync]);

  const request = async (contact) => {
    setRequesting(contact.usuario.id);
    try {
      await onRequestFriend(contact.usuario.telefone);
      setContacts(current => current.map(item => item.usuario.id === contact.usuario.id ? { ...item, solicitacao_enviada: true } : item));
    } finally {
      setRequesting(null);
    }
  };

  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: isMobilePadding(), display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16, borderRadius: 16, background: 'rgba(255,255,255,.72)', border: '1px solid rgba(8,9,11,.1)' }}><div style={{ flex: 1 }}><strong style={{ fontSize: 15 }}>Contactos do telemovel</strong><div style={{ fontSize: 11, color: 'rgba(8,9,11,.5)', marginTop: 3 }}>Mostra apenas contactos ja registados no ChatAAEE.</div></div><button onClick={sync} disabled={loading} style={{ border: 0, borderRadius: 10, padding: '9px 13px', background: '#08090b', color: '#fff', font: 'inherit', fontSize: 11, fontWeight: 650, cursor: loading ? 'wait' : 'pointer', opacity: loading ? .6 : 1 }}>{loading ? 'A sincronizar...' : 'Sincronizar'}</button></div>
      {error && <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(237,66,69,.1)', color: '#b91c1c', fontSize: 12 }}>{error}</div>}
      {contacts.map(contact => <div key={contact.usuario.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 13, borderRadius: 14, background: 'rgba(255,255,255,.66)', border: '1px solid rgba(8,9,11,.08)' }}><div style={{ width: 42, height: 42, borderRadius: '50%', background: 'linear-gradient(135deg,#fff,#cfcfd2)', color: '#08090b', display: 'grid', placeItems: 'center', fontWeight: 750 }}>{(contact.nome_contacto || contact.usuario.username).charAt(0).toUpperCase()}</div><div style={{ flex: 1, minWidth: 0 }}><strong style={{ fontSize: 13 }}>{contact.nome_contacto || contact.usuario.username}</strong><div style={{ fontSize: 11, color: 'rgba(8,9,11,.5)', marginTop: 2 }}>@{contact.usuario.username} · {contact.usuario.online ? 'Online' : 'Offline'}</div></div>{contact.is_amigo ? <span style={{ fontSize: 11, color: 'rgba(8,9,11,.5)' }}>Amigo</span> : contact.solicitacao_enviada ? <span style={{ fontSize: 11, color: 'rgba(8,9,11,.5)' }}>Pedido enviado</span> : <button onClick={() => request(contact)} disabled={requesting === contact.usuario.id} style={{ border: 0, borderRadius: 9, padding: '8px 11px', background: '#08090b', color: '#fff', font: 'inherit', fontSize: 10, fontWeight: 650, cursor: 'pointer' }}>Pedir amizade</button>}</div>)}
      {!loading && !error && !contacts.length && <div style={{ padding: 28, textAlign: 'center', color: 'rgba(8,9,11,.5)', fontSize: 12 }}>Nenhum contacto registado encontrado.</div>}
    </div>
  );
}

function isMobilePadding() {
  return window.innerWidth < 768 ? '12px 16px' : '18px 24px';
}

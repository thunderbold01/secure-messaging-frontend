import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { authService, userService, chatService, cryptoService, ecosystemService } from './services/api';
import { API_BASE, WS_BASE } from './config';
import { audioProgress, formatAudioTime, safeDuration } from './utils/audio';
import { formatMZLongDate, formatMZTime } from './utils/dateMZ.js';
import attention from './services/attention';
import pushManager from './services/pushManager';
import { setupNativeAttention } from './services/nativeAttention';
const AdminPanel = lazy(() => import('./AdminPanel'));
const MediaViewer = lazy(() => import('./MediaViewer'));
const MediaCallRelay = lazy(() => import('./MediaCallRelay'));
import EncryptButton from './components/EncryptButton';
import MorphSidebar from './components/MorphSidebar';
import CommunitySection from './components/CommunitySection';
import GroupSettings from './components/GroupSettings';
import ServerSettings from './components/ServerSettings';
import RoomCall from './RoomCall';
import ContactsPanel from './components/ContactsPanel';
import UpdateBanner from './components/UpdateBanner';

function escapeHtml(str) {
  if (typeof str !== 'string') return str;
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function normalizeEcosystemMessage(message) {
  const media = message.media_base64 ? `data:${message.media_type || 'audio/webm'};base64,${message.media_base64}` : null;
  return {
    id: message.id,
    remetente: message.sender?.username || message.remetente || '',
    conteudo: media || ((message.content ?? message.conteudo) || ''),
    enviada_em: message.created_at || message.enviada_em,
    tipo: media ? 'AUDIO' : 'TEXTO',
    reply_to: message.reply_to || null,
    is_pinned: Boolean(message.is_pinned),
    is_deleted: Boolean(message.is_deleted),
    edited_at: message.edited_at || null,
    reactions: message.reactions || [],
  };
}

function sanitizeInput(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[<>'"&]/g, function(c) {
    return {'<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;','&':'&amp;'}[c];
  });
}

function isTokenValid(token) {
  if (!token || typeof token !== 'string') return false;
  if (token.length < 10 || token.length > 200) return false;
  return true;
}

// Background image URL removed: the monochrome interface uses local CSS only.

const C = {
  bodyBg: 'rgba(255,255,255,0.42)',
  glass: 'rgba(255,255,255,0.52)',
  glassDark: '#ffffff',
  glassBorder: 'rgba(8,9,11,0.14)',
  glassBorderLight: 'rgba(8,9,11,0.07)',
  text: '#08090b',
  textSecondary: 'rgba(8,9,11,0.66)',
  textMuted: 'rgba(8,9,11,0.46)',
  accent: '#08090b',
  green: '#08090b',
  danger: '#ed4245',
  inputBg: 'rgba(8,9,11,0.035)',
  hover: 'rgba(8,9,11,0.05)',
  hoverBright: 'rgba(8,9,11,0.085)',
  msgSent: '#08090b',
  msgReceived: '#ffffff',
  online: '#08090b',
  offline: 'rgba(8,9,11,0.38)',
  idle: '#f0b232',
  dnd: '#ed4245',
};

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #ffffff, #d8d8da)',
  'linear-gradient(135deg, #f5f5f5, #c9c9cc)',
  'linear-gradient(135deg, #ffffff, #e2e2e4)',
  'linear-gradient(135deg, #ededee, #cfcfd2)',
  'linear-gradient(135deg, #ffffff, #dcdcdc)',
  'linear-gradient(135deg, #f2f2f3, #d2d2d5)',
];

const I = {
  Back: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>,
  Send: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>,
  Smile: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>,
  Mic: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg>,
  Attach: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Download: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><path d="M5 21h14"/></svg>,
  Search: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  Phone: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
  PhoneEnd: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/></svg>,
  Video: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>,
  VideoOff: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M16 16V8a2 2 0 0 0-2-2H5.5"/><path d="M12.5 15.5L16 19"/><path d="M2 2l20 20"/><path d="M10.66 6H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h5.34"/><polygon points="23 7 16 12 23 17 23 7"/></svg>,
  MicOff: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2c0 .76-.13 1.49-.35 2.17"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>,
  More: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>,
  Plus: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  X: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Image: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>,
  File: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  Logout: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
  UserPlus: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>,
  Lock: () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C.accent} strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  Check: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
  DoubleCheck: () => <svg width="16" height="14" viewBox="0 0 28 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 6 9 17 4 12"/><polyline points="24 6 15 17 12 14"/></svg>,
  Bot: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/></svg>,
  Settings: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  Call: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>,
  Users: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  Bell: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  Gift: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>,
  Sticker: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3z"/><polyline points="14 2 14 8 20 8"/></svg>,
  Gif: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><text x="6" y="15" fontSize="7" fill="currentColor" stroke="none" fontWeight="bold">GIF</text></svg>,
  Headset: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>,
  Minimize: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>,
  ChevronUp: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="18 15 12 9 6 15"/></svg>,
  Nitro: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>,
  CallIcon: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>,
  Spotify: () => <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>,
  Game: () => <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 9 19.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>,
  Stream: () => <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M21 3H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14zM5 15h14v3H5z"/></svg>,
};

const Avatar = ({ name, online, size = 42, isAI, statusColor }) => {
  const bg = isAI ? 'linear-gradient(135deg, #f5f5f5, #cfcfcf)' : AVATAR_GRADIENTS[((name||'').charCodeAt(0)||0) % AVATAR_GRADIENTS.length];
  const letter = isAI ? '' : (name||'?')[0].toUpperCase();
  const sColor = statusColor || (online ? C.online : C.offline);
  return (
    <div style={{ width:size, height:size, borderRadius:'50%', background:bg, color:'#08090b', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize: size * 0.4, position:'relative', flexShrink:0 }}>
      {isAI ? <I.Bot /> : letter}
      {online !== undefined && <span style={{ position:'absolute', bottom:-1, right:-1, width:Math.max(10, size*0.28), height:Math.max(10, size*0.28), borderRadius:'50%', background: sColor, border:`2.5px solid rgba(255,255,255,0.95)` }}/>}
    </div>
  );
};

const AudioPlayer = ({ src }) => {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const ref = useRef(null);
  return (
    <div style={{ display:'flex', alignItems:'center', gap:8, minWidth:200 }}>
      <audio ref={ref} src={src} onEnded={() => setPlaying(false)}
        onLoadedMetadata={() => setDuration(safeDuration(ref.current.duration))}
        onDurationChange={() => setDuration(safeDuration(ref.current.duration))}
        onTimeUpdate={e => setProgress(audioProgress(e.target.currentTime, e.target.duration))} />
      <button onClick={() => { if(ref.current.paused) { ref.current.play(); setPlaying(true); } else { ref.current.pause(); setPlaying(false); } }}
        style={{ width:32, height:32, borderRadius:'50%', background:C.accent, border:'none', color:'#ffffff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
        {playing
          ? <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
          : <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21"/></svg>}
      </button>
      <div style={{ flex:1 }}>
        <div style={{ height:3, background:C.inputBg, borderRadius:2, overflow:'hidden' }}>
          <div style={{ width:`${progress}%`, height:'100%', background:C.accent, borderRadius:2, transition:'width 0.1s linear' }} />
        </div>
        <div style={{ fontSize:10, color:C.textMuted, marginTop:2 }}>
          {formatAudioTime(duration)}
        </div>
      </div>
    </div>
  );
};


const mediaCache = new Map();

function LazyMedia({ message, children }) {
  const initialUrl = message.conteudo || mediaCache.get(message.id) || null;
  const [url, setUrl] = useState(initialUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const containerRef = useRef(null);

  const load = useCallback(async () => {
    if (url || loading) return;
    setLoading(true);
    setError('');
    try {
      const data = await chatService.getFileData(message.id);
      if (!data?.arquivo_base64) throw new Error('Ficheiro indisponivel');
      mediaCache.set(message.id, data.arquivo_base64);
      if (mediaCache.size > 12) {
        const oldest = mediaCache.keys().next().value;
        mediaCache.delete(oldest);
      }
      setUrl(data.arquivo_base64);
    } catch (error) {
      setError('Nao foi possivel carregar a midia.');
    } finally {
      setLoading(false);
    }
  }, [message.id, url, loading]);

  useEffect(() => {
    if (url) return undefined;
    const node = containerRef.current;
    if (!node) return undefined;
    if (!('IntersectionObserver' in window)) {
      load();
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: '250px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [url, load]);

  if (error) return <div style={{ padding: 12, color: '#dc2626', fontSize: 12 }}>{error}</div>;
  if (!url) return <div ref={containerRef} style={{ minWidth: 180, minHeight: 54, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', fontSize: 12 }}>{loading ? 'A carregar midia...' : 'Pre-visualizacao'}</div>;
  return children(url);
}

async function optimizeImageForUpload(file) {
  if (file.size < 500 * 1024 || typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.82));
    if (!blob || blob.size >= file.size) return file;
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'imagem';
    return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
  } catch (error) {
    return file;
  }
}


const EMOJI_LIST = ['😀','😂','🥰','😎','🤔','😢','😡','👍','👏','🙏','🔥','💜','🎉','🚀','🌟','🍀','🐱','🐶','⚽','🎮','🎵','📚','💡','✅'];
const STICKER_LIST = ['🎉','🔥','💜','😂','👍','🚀','🌟','🎮','🐱','🐶','🍀','💡'];
const GIF_LIST = [
  { name: 'celebrate', src: '/gifs/celebrate.gif' },
  { name: 'wave', src: '/gifs/wave.gif' },
  { name: 'heart', src: '/gifs/heart.gif' },
];
const GIFT_LIST = [
  { emoji: '🎁', name: 'Presente' },
  { emoji: '🌹', name: 'Flor' },
  { emoji: '🍰', name: 'Bolo' },
  { emoji: '⭐', name: 'Estrela' },
  { emoji: '🧸', name: 'Ursinho' },
  { emoji: '🏆', name: 'Troféu' },
];

function App() {
  const hasToken = isTokenValid(localStorage.getItem('token'));
  const savedUser = (() => { try {
    const raw = localStorage.getItem('user');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.username) return null;
    return parsed;
  } catch(e) { return null; } })();

  const [auth, setAuth] = useState(hasToken);
  const [user, setUser] = useState(savedUser);
  const [isAdmin, setIsAdmin] = useState(savedUser?.username === 'admin');
  const [selFriend, setSelFriend] = useState(null);
  const [activeGroup, setActiveGroup] = useState(null);
  const [groups, setGroups] = useState([]);
  const [groupMessages, setGroupMessages] = useState([]);
  const [servers, setServers] = useState([]);
  const [activeServer, setActiveServer] = useState(null);
  const [channels, setChannels] = useState([]);
  const [activeChannel, setActiveChannel] = useState(null);
  const [channelCategories, setChannelCategories] = useState([]);
  const [channelMessages, setChannelMessages] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [showContacts, setShowContacts] = useState(false);
  const [channelPresence, setChannelPresence] = useState({});
  const [serverLookup, setServerLookup] = useState(null);
  const [showAiChat, setShowAiChat] = useState(false);
  const [loading, setLoading] = useState(false);
  const [friends, setFriends] = useState([]);
  const [msgs, setMsgs] = useState([]);
  const [requests, setRequests] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [aiMessages, setAiMessages] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [sidebarView, setSidebarView] = useState('list');
  const [showRequests, setShowRequests] = useState(false);
  const [activeCall, setActiveCall] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [attachOpen, setAttachOpen] = useState(false);
  const [extraPanel, setExtraPanel] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [toast, setToast] = useState(null);
  const [messagePopup, setMessagePopup] = useState(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [apkAvailable, setApkAvailable] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [callMinimized, setCallMinimized] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [videoOn, setVideoOn] = useState(false);
  const [headsetOn, setHeadsetOn] = useState(true);
  const prevReqCount = useRef(0);
  const globalWsRef = useRef(null);
  const selectedConversationRef = useRef(null);
  const activeCallRef = useRef(null);
  const incomingCallRef = useRef(null);
  const msgEndRef = useRef(null);
  const inputRef = useRef(null);
  const attachRef = useRef(null);
  const messagePopupTimerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordTimerRef = useRef(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (!auth) return undefined;
    let active = true;
    Promise.all([ecosystemService.groups(), ecosystemService.servers()])
      .then(([groupResponse, serverResponse]) => {
        if (active) {
          setGroups(groupResponse.data.groups || []);
          setServers(serverResponse.data.servers || []);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [auth]);

  useEffect(() => { if(msgEndRef.current) msgEndRef.current.scrollIntoView({ behavior:'auto', block:'nearest' }); }, [msgs, aiMessages, groupMessages]);

  useEffect(() => {
    if(!selFriend?.conversa_id || showAiChat || activeGroup) return;
    let active = true;
    let inFlight = false;
    const poll = async () => {
      if(!active || inFlight || document.hidden) return;
      inFlight = true;
      try { const r = await chatService.getMessages(selFriend.conversa_id); if(active) setMsgs(r.data.mensagens || []); }
      catch(e) {}
      finally { inFlight = false; }
    };
    poll();
    const i = setInterval(poll, 5000);
    return () => { active = false; clearInterval(i); };
  }, [selFriend?.conversa_id, showAiChat, activeGroup]);

  useEffect(() => {
    if(!activeGroup?.id) return undefined;
    let active = true;
    let inFlight = false;
    const poll = async () => {
      if(!active || inFlight || document.hidden) return;
      inFlight = true;
      try {
        const response = await ecosystemService.groupMessages(activeGroup.id);
        if(active) setGroupMessages((response.data.messages || []).map(normalizeEcosystemMessage));
      } catch (error) {}
      finally { inFlight = false; }
    };
    poll();
    const interval = setInterval(poll, 5000);
    return () => { active = false; clearInterval(interval); };
  }, [activeGroup?.id]);

  useEffect(() => {
    if(!activeChannel?.id) return undefined;
    let active = true;
    let inFlight = false;
    const poll = async () => {
      if(!active || inFlight || document.hidden) return;
      inFlight = true;
      try {
        const response = await ecosystemService.channelMessages(activeChannel.id);
        if(active) setChannelMessages((response.data.messages || []).map(normalizeEcosystemMessage));
      } catch (error) {}
      finally { inFlight = false; }
    };
    poll();
    const interval = setInterval(poll, 5000);
    return () => { active = false; clearInterval(interval); };
  }, [activeChannel?.id]);

  useEffect(() => {
    if(!auth || isAdmin) return;
    let active = true;
    let inFlight = false;
    const poll = async () => {
      if(!active || inFlight || document.hidden) return;
      inFlight = true;
      try {
        const [fr, rq] = await Promise.all([userService.getFriends(), userService.getFriendRequests()]);
        if(active) {
          const newRecebidas = rq.data.recebidas || [];
          if(newRecebidas.length > prevReqCount.current && prevReqCount.current > 0) {
            setToast({ text: 'Novo pedido de amizade de ' + newRecebidas[0]?.remetente + '!', type:'friend' });
            setTimeout(() => setToast(null), 5000);
          }
          prevReqCount.current = newRecebidas.length;
          setFriends(fr.data.amigos || []); setRequests(newRecebidas);
        }
      } catch(e) {}
      finally { inFlight = false; }
    };
    poll();
    const i = setInterval(poll, 5000);
    return () => { active = false; clearInterval(i); };
  }, [auth, isAdmin]);

  useEffect(() => { if(auth && user && !isAdmin) gerarChavesSeNecessario(); }, [auth, user, isAdmin]);

  useEffect(() => {
    const handleClick = (e) => { if(attachRef.current && !attachRef.current.contains(e.target)) setAttachOpen(false); };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => { selectedConversationRef.current = selFriend?.conversa_id || null; }, [selFriend?.conversa_id]);
  useEffect(() => { activeCallRef.current = activeCall; }, [activeCall]);
  useEffect(() => { incomingCallRef.current = incomingCall; }, [incomingCall]);

  useEffect(() => {
    setupNativeAttention();
    window.addEventListener('capacitor:ready', setupNativeAttention);
    return () => window.removeEventListener('capacitor:ready', setupNativeAttention);
  }, []);

  useEffect(() => {
    if (!auth || isAdmin || !user) return undefined;
    let active = true;
    pushManager.init().then(async (supported) => {
      if (!active || !supported) return;
      const subscribed = await pushManager.checkSubscription();
      if (active) setNotificationsEnabled(subscribed);
    });
    fetch('/downloads/ChatAAEE.apk', { method: 'HEAD', cache: 'no-store' })
      .then(response => { if (active) setApkAvailable(response.ok); })
      .catch(() => { if (active) setApkAvailable(false); });
    return () => {
      active = false;
      attention.clear();
      if (messagePopupTimerRef.current) clearTimeout(messagePopupTimerRef.current);
    };
  }, [auth, isAdmin, user]);

  useEffect(() => {
    if(!auth || isAdmin || !user) return;
    let ws = null;
    let reconnectTimeout = null;
    let closed = false;

    const connectWs = () => {
      if(closed) return;
      const token = localStorage.getItem('token');
      if(!isTokenValid(token)) return;
      const wsUrl = WS_BASE + '?token=' + encodeURIComponent(token);

      ws = new WebSocket(wsUrl);
      globalWsRef.current = ws;

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if(data.type === 'incoming_call' && !activeCallRef.current) {
          setIncomingCall({ userId: data.sender_id, username: data.sender_name, callType: data.call_type });
          attention.startCall();
          try { window.focus(); } catch(e) {}
        }
        if(data.type === 'call_end' && incomingCallRef.current) {
          attention.stopCall();
          setIncomingCall(null);
        }
        if(data.type === 'new_message') {
          const isOpenHere = selectedConversationRef.current === data.conversation_id && !document.hidden;
          if(!isOpenHere) {
            const labels = { TEXTO:'Nova mensagem', IMAGEM:'Nova imagem', VIDEO:'Novo video', AUDIO:'Novo audio', ARQUIVO:'Novo ficheiro' };
            const sender = data.sender || data.sender_name || 'Contato';
            const label = labels[data.message_type] || 'Nova mensagem';
            attention.startMessage();
            attention.showMessagePopup({ sender, type: data.message_type, conversation_id: data.conversation_id });
            setMessagePopup({ id: Date.now(), sender, label, conversationId: data.conversation_id });
            if(messagePopupTimerRef.current) clearTimeout(messagePopupTimerRef.current);
            messagePopupTimerRef.current = setTimeout(() => setMessagePopup(null), 5000);
          }
          if(selectedConversationRef.current && data.conversation_id === selectedConversationRef.current) {
            chatService.getMessages(selectedConversationRef.current)
              .then(r => setMsgs(r.data.mensagens || []))
              .catch(() => {});
          }
        }
      };

      ws.onclose = () => {
        if(!closed) reconnectTimeout = setTimeout(connectWs, 3000);
      };
    };

    connectWs();
    return () => {
      closed = true;
      if(ws) { ws.onclose = null; ws.close(); }
      if(reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, [auth, isAdmin, user]);

  const gerarChavesSeNecessario = async () => {
    try { const v = await cryptoService.verificarChaves(); if(!v.data.tem_chaves) await cryptoService.gerarChavesRSA(); } catch(e) {}
  };

  const doLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const username = e.target.username.value.trim();
      const password = e.target.password.value;
      if (!username || !password) { alert('Preencha todos os campos'); setLoading(false); return; }
      if (username.length < 3 || username.length > 30) { alert('Username invalido'); setLoading(false); return; }
      if (password.length < 8) { alert('Password deve ter pelo menos 8 caracteres'); setLoading(false); return; }
      const r = await authService.login({ username, password });
      setUser(r.data.usuario); setAuth(true);
      localStorage.setItem('token', r.data.token);
      localStorage.setItem('user', JSON.stringify(r.data.usuario));
      setIsAdmin(r.data.usuario.username === 'admin');
    } catch(err) { alert('Credenciais invalidas'); } finally { setLoading(false); }
  };

  const doLogout = () => {
    attention.clear();
    pushManager.unsubscribe();
    try { chatService.getConversations?.(); } catch(e) {}
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.replace('/login.html');
  };

  const loadGroups = useCallback(async () => {
    try {
      const response = await ecosystemService.groups();
      setGroups(response.data.groups || []);
    } catch (error) {}
  }, []);

  const loadServers = useCallback(async () => {
    try {
      const response = await ecosystemService.servers();
      setServers(response.data.servers || []);
    } catch (error) {}
  }, []);

  const searchEcosystem = useCallback(async (query) => {
    const term = query.trim();
    if (!term) {
      setServerLookup(null);
      await Promise.all([loadGroups(), loadServers()]);
      return;
    }
    try {
      const response = await ecosystemService.search(term);
      setGroups(response.data.groups || []);
      setServers(response.data.servers || []);
      const numeric = /^#?\d+$/.test(term);
      setServerLookup(numeric && response.data.servers?.[0] ? response.data.servers[0] : null);
    } catch (error) {}
  }, [loadGroups, loadServers]);

  const notifyCreated = (message) => {
    setToast({ text: message, type: 'success' });
    setTimeout(() => setToast(null), 4500);
    try {
      attention.playChime();
      attention.vibrate([100, 50, 100]);
      window.chataaeeNative?.message?.({ sender: 'ChatAAEE', type: 'TEXTO' });
      if (window.Notification?.permission === 'granted') {
        new window.Notification('ChatAAEE', { body: message, tag: `created-${Date.now()}` });
      }
    } catch (error) {}
  };

  const createGroup = async (data, participants = []) => {
    try {
      const payload = typeof data === 'string' ? { name: data, participants } : data;
      await ecosystemService.createGroup(payload);
      await loadGroups();
      notifyCreated('Grupo criado com sucesso.');
      return true;
    } catch (error) {
      setToast({ text: error.response?.data?.error || 'Nao foi possivel criar o grupo', type: 'error' });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  };

  const selectGroup = async (group) => {
    setShowContacts(false);
    setSelFriend(null);
    setActiveChannel(null);
    setShowAiChat(false);
    setShowRequests(false);
    setActiveGroup(group);
    setGroupMessages([]);
    setNewMsg('');
    try {
      const [detail, messages] = await Promise.all([
        ecosystemService.groupDetail(group.id),
        ecosystemService.groupMessages(group.id),
      ]);
      setActiveGroup(detail.data);
      setGroupMessages((messages.data.messages || []).map(normalizeEcosystemMessage));
    } catch (error) {}
    if (isMobile) setSidebarView('chat');
  };

  const addGroupMember = async (userId) => {
    if (!activeGroup?.is_admin) return false;
    try {
      const response = await ecosystemService.addGroupMember(activeGroup.id, userId);
      setActiveGroup(response.data);
      await loadGroups();
      notifyCreated('Amigo adicionado ao grupo.');
      return true;
    } catch (error) {
      setToast({ text: error.response?.data?.error || 'Nao foi possivel adicionar o amigo', type: 'error' });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  };

  const removeGroupMember = async (userId) => {
    if (!activeGroup?.is_admin) return false;
    try {
      const response = await ecosystemService.removeGroupMember(activeGroup.id, userId);
      setActiveGroup(response.data);
      await loadGroups();
      notifyCreated('Membro removido do grupo.');
      return true;
    } catch (error) {
      setToast({ text: error.response?.data?.error || 'Nao foi possivel remover o membro', type: 'error' });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  };

  const promoteGroupAdmin = async (userId) => {
    if (!activeGroup?.is_admin) return false;
    try {
      const response = await ecosystemService.promoteGroupAdmin(activeGroup.id, userId);
      setActiveGroup(response.data);
      notifyCreated('Membro promovido a administrador.');
      return true;
    } catch (error) {
      setToast({ text: error.response?.data?.error || 'Nao foi possivel promover o membro', type: 'error' });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  };

  const demoteGroupAdmin = async (userId) => {
    if (!activeGroup?.is_admin) return false;
    try {
      const response = await ecosystemService.demoteGroupAdmin(activeGroup.id, userId);
      setActiveGroup(response.data);
      notifyCreated('Cargo de administrador removido.');
      return true;
    } catch (error) {
      setToast({ text: error.response?.data?.error || 'Nao foi possivel rebaixar o administrador', type: 'error' });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  };

  const leaveGroup = async () => {
    try {
      await ecosystemService.leaveGroup(activeGroup.id);
      setActiveGroup(null);
      setGroupMessages([]);
      await loadGroups();
      notifyCreated('Saiste do grupo.');
      return true;
    } catch (error) {
      setToast({ text: error.response?.data?.error || 'Nao foi possivel sair do grupo', type: 'error' });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  };

  const createServer = async (data) => {
    try {
      const payload = typeof data === 'string' ? { name: data, is_public: true } : { is_public: true, ...data };
      await ecosystemService.createServer(payload);
      await loadServers();
      notifyCreated('Servidor criado com sucesso.');
      return true;
    } catch (error) {
      setToast({ text: error.response?.data?.error || 'Nao foi possivel criar o servidor', type: 'error' });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  };

  const joinServer = async (server) => {
    try {
      await ecosystemService.joinServer(server.id);
      await loadServers();
      if (activeServer?.id === server.id) await loadChannels(server.id);
      notifyCreated('Entrada no servidor concluida.');
      return true;
    } catch (error) {
      setToast({ text: error.response?.data?.error || 'Nao foi possivel entrar no servidor', type: 'error' });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  };

  const joinServerLookup = async () => {
    if (!serverLookup) return false;
    const joined = await joinServer(serverLookup);
    if (joined) setServerLookup(null);
    return joined;
  };

  const loadChannels = useCallback(async (serverId) => {
    try {
      const response = await ecosystemService.channels(serverId);
      const items = response.data.channels || [];
      setChannels(items);
      setChannelCategories(response.data.categories || []);
      const mediaChannels = items.filter(channel => channel.kind === 'voice' || channel.kind === 'video');
      const entries = await Promise.all(mediaChannels.map(async channel => {
        try {
          const presence = await ecosystemService.channelParticipants(channel.id);
          return [channel.id, presence.data.participants || []];
        } catch (error) {
          return [channel.id, []];
        }
      }));
      setChannelPresence(Object.fromEntries(entries));
    } catch (error) {}
  }, []);

  useEffect(() => {
    if (!activeServer?.id) return undefined;
    const interval = setInterval(() => loadChannels(activeServer.id), 5000);
    return () => clearInterval(interval);
  }, [activeServer?.id, loadChannels]);

  const selectContacts = () => {
    setSelFriend(null);
    setActiveGroup(null);
    setActiveChannel(null);
    setActiveRoom(null);
    setShowAiChat(false);
    setShowRequests(false);
    setShowContacts(true);
    if (isMobile) setSidebarView('chat');
  };

  const selectServer = async (server) => {
    setShowContacts(false);
    setSelFriend(null);
    setActiveGroup(null);
    setShowAiChat(false);
    setShowRequests(false);
    setActiveServer(server);
    setActiveChannel(null);
    setChannelMessages([]);
    setNewMsg('');
    try {
      const detail = await ecosystemService.serverDetail(server.id);
      setActiveServer(detail.data);
    } catch (error) {}
    await loadChannels(server.id);
    if (isMobile) setSidebarView('chat');
  };

  const addServerMember = async (userId) => {
    if (!activeServer?.can_manage) return false;
    try {
      const response = await ecosystemService.addServerMember(activeServer.id, userId);
      setActiveServer(response.data);
      await loadServers();
      notifyCreated('Membro adicionado ao servidor.');
      return true;
    } catch (error) {
      setToast({ text: error.response?.data?.error || 'Nao foi possivel adicionar o membro', type: 'error' });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  };

  const removeServerMember = async (userId) => {
    if (!activeServer?.can_manage) return false;
    try {
      const response = await ecosystemService.removeServerMember(activeServer.id, userId);
      setActiveServer(response.data);
      await loadServers();
      notifyCreated('Membro removido do servidor.');
      return true;
    } catch (error) {
      setToast({ text: error.response?.data?.error || 'Nao foi possivel remover o membro', type: 'error' });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  };

  const updateServerMemberRole = async (userId, role, extra = {}) => {
    if (!activeServer?.can_manage) return false;
    try {
      const response = await ecosystemService.updateServerMemberRole(activeServer.id, userId, role, extra);
      setActiveServer(response.data);
      await loadServers();
      notifyCreated('Cargo atualizado no servidor.');
      return true;
    } catch (error) {
      setToast({ text: error.response?.data?.error || 'Nao foi possivel atualizar o cargo', type: 'error' });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  };

  const leaveServer = async () => {
    try {
      await ecosystemService.leaveServer(activeServer.id);
      setActiveServer(null);
      setActiveChannel(null);
      setChannelMessages([]);
      await loadServers();
      notifyCreated('Saiste do servidor.');
      return true;
    } catch (error) {
      setToast({ text: error.response?.data?.error || 'Nao foi possivel sair do servidor', type: 'error' });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  };

  const createChannel = async (data) => {
    if (!activeServer?.can_manage) return false;
    try {
      const payload = typeof data === 'string' ? { name: data, kind: 'text' } : data;
      await ecosystemService.createChannel(activeServer.id, payload);
      await loadChannels(activeServer.id);
      notifyCreated('Canal criado com sucesso.');
      return true;
    } catch (error) {
      setToast({ text: error.response?.data?.error || 'Nao foi possivel criar o canal', type: 'error' });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  };

  const startRoomCall = (room, callType, title) => setActiveRoom({ room, callType, title });

  const selectChannel = async (channel) => {
    setShowContacts(false);
    setSelFriend(null);
    setActiveGroup(null);
    setShowAiChat(false);
    setShowRequests(false);
    setActiveChannel(channel);
    setChannelMessages([]);
    setNewMsg('');
    try {
      const response = await ecosystemService.channelMessages(channel.id);
      setChannelMessages((response.data.messages || []).map(normalizeEcosystemMessage));
    } catch (error) {}
    if (isMobile) setSidebarView('chat');
    if (channel.kind === 'voice' || channel.kind === 'video') {
      startRoomCall(`channel:${channel.id}`, channel.kind, `${activeServer?.name || 'Servidor'} · ${channel.name}`);
    }
  };

  const selectFriend = (f) => { if(f?.id === 'ai') openAiChat(); else { setShowContacts(false); setSelFriend(f); setActiveGroup(null); setActiveChannel(null); setActiveRoom(null); setShowAiChat(false); setShowRequests(false); if(isMobile) setSidebarView('chat'); } };

  const openAiChat = () => { if(!showAiChat) setAiMessages([{ role:'assistant', content:'Ola! Sou o Thunderbold_AI. Como posso ajudar?', id:Date.now() }]); setShowContacts(false); setShowAiChat(true); setSelFriend(null); setActiveGroup(null); setActiveChannel(null); setActiveRoom(null); setShowRequests(false); if(isMobile) setSidebarView('chat'); };

  const sendMsg = useCallback(async (overrideText) => {
    const m = (typeof overrideText === 'string' ? overrideText : newMsg).trim();
    if(!m) return;
    if(m.length > 5000) { setToast({text:'Mensagem muito longa (max 5000)', type:'error'}); setTimeout(() => setToast(null), 3000); return; }
    if (activeGroup) {
      const tempId = Date.now();
      setGroupMessages(p => [...p, { id:tempId, remetente:user.username, conteudo:m, enviada_em:new Date().toISOString(), tipo:'TEXTO', temp:true }]);
      setNewMsg('');
      try {
        await ecosystemService.sendGroupMessage(activeGroup.id, m);
        const response = await ecosystemService.groupMessages(activeGroup.id);
        setGroupMessages((response.data.messages || []).map(normalizeEcosystemMessage));
      } catch (error) {
        setGroupMessages(p => p.filter(message => message.id !== tempId));
        setNewMsg(m);
      }
      return;
    }
    if (activeChannel) {
      const tempId = Date.now();
      setChannelMessages(p => [...p, { id:tempId, remetente:user.username, conteudo:m, enviada_em:new Date().toISOString(), tipo:'TEXTO', temp:true }]);
      setNewMsg('');
      try {
        await ecosystemService.sendChannelMessage(activeChannel.id, m);
        const response = await ecosystemService.channelMessages(activeChannel.id);
        setChannelMessages((response.data.messages || []).map(normalizeEcosystemMessage));
      } catch (error) {
        setChannelMessages(p => p.filter(message => message.id !== tempId));
        setNewMsg(m);
      }
      return;
    }
    if(!selFriend?.conversa_id) return;
    const tempId = Date.now();
    setMsgs(p => [...p, { id:tempId, remetente:user.username, conteudo:m, enviada_em:new Date().toISOString(), temp:true }]);
    setNewMsg('');
    try { await chatService.sendMessage(selFriend.conversa_id, m); const r = await chatService.getMessages(selFriend.conversa_id); setMsgs(r.data.mensagens || []); }
    catch(e) { setMsgs(p => p.filter(msg => msg.id !== tempId)); setNewMsg(m); }
  }, [newMsg, selFriend, activeGroup, activeChannel, user]);

  const insertText = (textToInsert) => {
    const input = inputRef.current;
    const current = showAiChat ? aiInput : newMsg;
    const start = input?.selectionStart ?? current.length;
    const end = input?.selectionEnd ?? start;
    const next = current.slice(0, start) + textToInsert + current.slice(end);
    if (showAiChat) setAiInput(next); else setNewMsg(next);
    setExtraPanel(null);
    requestAnimationFrame(() => {
      input?.focus();
      const cursor = start + textToInsert.length;
      input?.setSelectionRange(cursor, cursor);
    });
  };

  const sendExtraText = (textToSend) => {
    setExtraPanel(null);
    if (showAiChat) insertText(textToSend);
    else sendMsg(textToSend);
  };

  const sendGif = async (gif) => {
    setExtraPanel(null);
    try {
      const response = await fetch(gif.src);
      if (!response.ok) throw new Error('GIF indisponivel');
      const blob = await response.blob();
      const file = new File([blob], `${gif.name}.gif`, { type: 'image/gif' });
      await handleFileUpload(file, 'IMAGEM');
    } catch (error) {
      alert('Erro ao enviar GIF');
    }
  };

  const handleFileUpload = useCallback(async (file, tipo) => {
    if(!file || !selFriend?.conversa_id) return;
    const maxSize = 10 * 1024 * 1024;
    if(file.size > maxSize) { alert('Arquivo muito grande (maximo 10MB)'); return; }
    const allowedExts = {
      'IMAGEM': ['jpg', 'jpeg', 'png', 'gif', 'webp'],
      'VIDEO': ['mp4', 'webm', 'ogg'],
      'AUDIO': ['webm', 'ogg', 'mp3', 'wav'],
      'ARQUIVO': ['pdf', 'doc', 'docx', 'txt', 'zip', 'rar']
    };
    const uploadFile = tipo === 'IMAGEM' ? await optimizeImageForUpload(file) : file;
    const ext = uploadFile.name.split('.').pop().toLowerCase();
    if(allowedExts[tipo] && !allowedExts[tipo].includes(ext)) { alert('Tipo de arquivo nao permitido'); return; }
    setAttachOpen(false);
    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const base64 = ev.target.result;
        const mime = tipo === 'IMAGEM' ? 'image/' + (ext === 'jpg' ? 'jpeg' : ext) :
                     tipo === 'VIDEO' ? 'video/' + ext :
                     tipo === 'AUDIO' ? uploadFile.type || 'audio/webm' : uploadFile.type || 'application/octet-stream';
        await chatService.sendFile(selFriend.conversa_id, base64, tipo, uploadFile.name, mime);
        const r = await chatService.getMessages(selFriend.conversa_id);
        setMsgs(r.data.mensagens || []);
        setUploading(false);
      };
      reader.readAsDataURL(uploadFile);
    } catch(e) { setUploading(false); }
  }, [selFriend]);

  const sendToAI = useCallback(async () => {
    if(!aiInput.trim() || aiLoading) return;
    const msgText = aiInput.trim();
    if(msgText.length > 2000) { setToast({text:'Mensagem muito longa', type:'error'}); setTimeout(() => setToast(null), 3000); return; }
    setAiMessages(p => [...p, { role:'user', content:msgText, id:Date.now() }]);
    setAiInput(''); setAiLoading(true);
    try {
      const token = localStorage.getItem('token');
      if(!isTokenValid(token)) { window.location.replace('/login.html'); return; }
      const apiBase = API_BASE;
      const r = await fetch(apiBase + '/ai/chat/', { method:'POST', headers:{'Content-Type':'application/json','Authorization':'Token '+token}, body:JSON.stringify({mensagem:msgText}) });
      const d = await r.json();
      setAiMessages(p => [...p, { role:'assistant', content:d.reply || 'Sem resposta.', agent:d.agent_name, id:Date.now()+1 }]);
    } catch(e) { setAiMessages(p => [...p, { role:'assistant', content:'Erro de conexao.', id:Date.now()+1 }]); } finally { setAiLoading(false); }
  }, [aiInput, aiLoading]);

  const acceptReq = async (id) => { if(!id) return; try { await userService.respondToRequest(id, 'ACEITAR'); const [fr, rq] = await Promise.all([userService.getFriends(), userService.getFriendRequests()]); setFriends(fr.data.amigos || []); setRequests(rq.data.recebidas || []); } catch(e) {} };
  const rejectReq = async (id) => { if(!id) return; try { await userService.respondToRequest(id, 'RECUSAR'); const rq = await userService.getFriendRequests(); setRequests(rq.data.recebidas || []); } catch(e) {} };
  const doSearch = async () => { if(!searchPhone.trim()) return; const cleanPhone = searchPhone.replace(/\D/g, ''); if(cleanPhone.length < 9 || cleanPhone.length > 15) { alert('Telefone invalido'); return; } try { const r = await userService.searchByPhone(cleanPhone); setSearchResult(r.data); } catch(e) { setSearchResult(null); } };
  const sendFriendRequest = async () => { try { await userService.sendFriendRequest(searchResult.usuario.telefone); alert('Solicitacao enviada!'); setShowSearchModal(false); setSearchResult(null); setSearchPhone(''); } catch(e) { alert(e.response?.data?.erro || 'Erro'); } };
  const requestContactFriend = async (phone) => {
    await userService.sendFriendRequest(phone);
    notifyCreated('Pedido de amizade enviado.');
  };

  const startRecording = async () => {
    try {
      if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Acesso ao microfone requer HTTPS');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : null);
      if (!mimeType) throw new Error('Navegador nao suporta gravacao de audio WebM');
      const mr = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 24000 });
      audioChunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mr.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = async (ev) => {
          setUploading(true);
          try {
            if (activeGroup) {
              const encoded = String(ev.target.result).split(',')[1] || '';
              await ecosystemService.sendGroupAudio(activeGroup.id, encoded, 'gravacao.webm', 'audio/webm');
              const response = await ecosystemService.groupMessages(activeGroup.id);
              setGroupMessages((response.data.messages || []).map(normalizeEcosystemMessage));
            } else if (selFriend?.conversa_id) {
              await chatService.sendFile(selFriend.conversa_id, ev.target.result, 'AUDIO', 'gravacao.webm', 'audio/webm', true);
              const r = await chatService.getMessages(selFriend.conversa_id);
              setMsgs(r.data.mensagens || []);
            }
          } catch(e) { alert('Erro ao enviar audio'); }
          setUploading(false);
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = mr;
      mr.start(1000);
      setRecording(true);
      setRecordTime(0);
      recordTimerRef.current = setInterval(() => setRecordTime(p => p + 1), 1000);
    } catch(e) {
      if (!window.isSecureContext) alert('Abra a aplicacao por HTTPS para usar o microfone.');
      else if (e.name === 'NotAllowedError') alert('Permissao do microfone negada. Autorize o microfone nas definicoes do navegador.');
      else if (e.name === 'NotFoundError') alert('Nenhum microfone encontrado.');
      else alert(e.message || 'Erro ao acessar o microfone.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    if (recordTimerRef.current) { clearInterval(recordTimerRef.current); recordTimerRef.current = null; }
    setRecording(false);
    setRecordTime(0);
  };

  const toggleRecording = () => {
    if (recording) stopRecording(); else startRecording();
  };

  const prepareCallMedia = async (type) => {
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Abra a aplicacao por HTTPS para fazer chamadas.');
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error('Este navegador nao suporta audio de chamada.');
    let audioContext;
    try {
      audioContext = new AudioContextClass({ sampleRate: 16000, latencyHint: 'interactive' });
    } catch (error) {
      audioContext = new AudioContextClass();
    }
    try {
      if (audioContext.state === 'suspended') await audioContext.resume();
      const audio = { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true };
      const video = type === 'video' ? { width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 15 }, facingMode: 'user' } : false;
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio, video });
      } catch (error) {
        if (type !== 'video' || error.name === 'NotAllowedError' || error.name === 'NotFoundError') throw error;
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: true });
      }
      return { stream, audioContext };
    } catch (error) {
      audioContext.close().catch(() => {});
      throw error;
    }
  };

  const startCall = async (type) => {
    if (!selFriend?.id) return;
    try {
      const media = await prepareCallMedia(type);
      setActiveCall({ user: selFriend.username, userId: selFriend.id, type, caller: true, ...media });
    } catch (error) {
      if (error.name === 'NotAllowedError') alert('Permissao do microfone/camera negada. Autorize nas definicoes do site.');
      else if (error.name === 'NotFoundError') alert('Microfone/camera nao encontrado.');
      else alert(error.message || 'Nao foi possivel iniciar a chamada.');
    }
  };

  const acceptIncomingCall = async () => {
    attention.stopCall();
    if (!incomingCall) return;
    const call = incomingCall;
    try {
      const media = await prepareCallMedia(call.callType);
      setActiveCall({ user: call.username, userId: call.userId, type: call.callType, caller: false, ...media });
      setIncomingCall(null);
    } catch (error) {
      if (globalWsRef.current && globalWsRef.current.readyState === 1) {
        globalWsRef.current.send(JSON.stringify({ type: 'call_reject', target_user_id: call.userId }));
      }
      setIncomingCall(null);
      if (error.name === 'NotAllowedError') alert('Permissao do microfone/camera negada. Autorize nas definicoes do site.');
      else if (error.name === 'NotFoundError') alert('Microfone/camera nao encontrado.');
      else alert(error.message || 'Nao foi possivel atender a chamada.');
    }
  };

  const rejectIncomingCall = () => {
    attention.stopCall();
    if(globalWsRef.current && globalWsRef.current.readyState === 1) {
      globalWsRef.current.send(JSON.stringify({ type: 'call_reject', target_user_id: incomingCall.userId }));
    }
    setIncomingCall(null);
  };

  const toggleNotifications = async () => {
    if (notificationsEnabled) {
      await pushManager.unsubscribe();
      setNotificationsEnabled(false);
      setToast({ text: 'Notificacoes desativadas', type: 'info' });
    } else {
      const result = await pushManager.requestPermission();
      setNotificationsEnabled(result.success);
      setToast({ text: result.success ? 'Notificacoes ativadas' : 'Permissao de notificacoes nao concedida', type: result.success ? 'success' : 'error' });
    }
    setTimeout(() => setToast(null), 3500);
  };

  const closeMessagePopup = () => {
    attention.stopMessage();
    setMessagePopup(null);
    if (messagePopupTimerRef.current) clearTimeout(messagePopupTimerRef.current);
  };

  const ft = (iso) => formatMZTime(iso);
  const todayMZ = formatMZLongDate();

  if(auth && isAdmin) return <Suspense fallback={null}><div style={{ height:'100dvh', width:'100vw', background:C.bodyBg, fontFamily:'"Segoe UI Variable", "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif', overflow:'hidden' }}><AdminPanel user={user} onLogout={doLogout} /></div></Suspense>;

  if(!auth) {
    window.location.href = '/login.html';
    return null;
  }

  const showSidebar = !isMobile || sidebarView === 'list';
  const showChat = !isMobile || sidebarView === 'chat';
  const activeMessages = showAiChat ? aiMessages : activeGroup ? groupMessages : activeChannel ? channelMessages : msgs;
  const activeName = showContacts ? 'Contactos' : showAiChat ? 'Thunderbold AI' : activeGroup ? `#${activeGroup.public_id} ${activeGroup.name}` : activeChannel ? `# ${activeChannel.name}` : activeServer ? `#${activeServer.public_id} ${activeServer.name}` : selFriend?.username;
  const isEcosystemChat = Boolean(activeGroup || activeChannel);
  const isContactsView = Boolean(showContacts);
  const isServerOverview = Boolean(activeServer && !activeChannel);

  const downloadMedia = async (msg) => {
    if (!msg?.id || downloadingId) return;
    setDownloadingId(msg.id);
    try {
      await chatService.downloadFile(msg.id, msg.nome_arquivo);
    } catch (error) {
      alert(error.response?.data?.erro || error.message || 'Erro ao baixar ficheiro');
    } finally {
      setDownloadingId(null);
    }
  };

  const renderMedia = (msg) => {
    const safeContent = typeof msg.conteudo === 'string' ? msg.conteudo : '';
    const safeName = typeof msg.nome_arquivo === 'string' ? msg.nome_arquivo : 'Ficheiro';
    const canDownload = !isEcosystemChat && !(msg.tipo === 'AUDIO' && (msg.is_recording || /^gravacao/i.test(safeName)));
    const downloadButton = canDownload ? (
      <button
        onClick={(event) => { event.stopPropagation(); downloadMedia(msg); }}
        disabled={downloadingId === msg.id}
        title="Baixar ficheiro"
        aria-label="Baixar ficheiro"
        style={{ position:'absolute', top:6, right:6, zIndex:2, width:30, height:30, borderRadius:'50%', border:'none', background:'rgba(15,23,42,0.78)', color:'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', fontSize:15 }}
      >
        {downloadingId === msg.id ? '…' : '⬇'}
      </button>
    ) : null;

    if(msg.tipo === 'AUDIO') return <LazyMedia message={msg}>{url => <div style={{ position:'relative', display:'inline-block' }}><AudioPlayer src={url} />{downloadButton}</div>}</LazyMedia>;
    if(msg.tipo === 'VIDEO') return <LazyMedia message={msg}>{url => <div style={{ position:'relative', display:'inline-block' }}><video src={url} controls style={{ maxWidth:330, maxHeight:250, borderRadius:12, background:'#000', display:'block' }} preload="metadata" />{downloadButton}</div>}</LazyMedia>;
    if(msg.tipo === 'IMAGEM') return <LazyMedia message={msg}>{url => <div style={{ position:'relative', display:'inline-block' }}><img src={url} alt="" style={{ maxWidth:330, maxHeight:280, borderRadius:12, cursor:'pointer', display:'block' }} onClick={() => setSelectedMedia({ ...msg, conteudo: url })} />{downloadButton}</div>}</LazyMedia>;
    return (
      <button
        onClick={() => downloadMedia(msg)}
        disabled={downloadingId === msg.id}
        style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', borderRadius:10, border:'1px solid #dbe2ea', background:C.inputBg, color:C.text, cursor:'pointer', maxWidth:'100%' }}
      >
        <I.File />
        <span style={{ fontSize:13, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{escapeHtml(safeName)}</span>
        <span style={{ fontSize:12, color:C.accent, fontWeight:600 }}>{downloadingId === msg.id ? 'A baixar…' : 'Baixar'}</span>
      </button>
    );
  };

  return (
    <div style={{ height:'100dvh', width:'100vw', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'"Segoe UI Variable", "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif', overflow:'hidden', position:'relative' }}>
      <style>{`
        ::-webkit-scrollbar{width:6px}::-webkit-scrollbar-track{background:rgba(8,9,11,0.03)}::-webkit-scrollbar-thumb{background:rgba(8,9,11,0.18);border-radius:3px}::-webkit-scrollbar-thumb:hover{background:rgba(8,9,11,0.28)}
        *{box-sizing:border-box;margin:0;padding:0}input:focus,textarea:focus{outline:none}
        @keyframes fadeUp{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes typing{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-4px)}}
        @keyframes slideUp{from{transform:translateY(20px);opacity:0}to{transform:translateY(0);opacity:1}}
        @keyframes wave{0%,100%{height:4px}50%{height:18px}}
        @keyframes serverHover{from{border-radius:50%}to{border-radius:16px}}
        @keyframes ringPulse{0%{box-shadow:0 0 0 0 rgba(8,9,11,0.28)}100%{box-shadow:0 0 0 12px rgba(8,9,11,0)}}
        .server-icon{transition:all 0.2s ease}
        .server-icon:hover{border-radius:16px!important;transform:scale(1.05)}
        .server-icon.active{border-radius:16px!important}
        .dm-item{transition:background 0.15s ease}
        .dm-item:hover{background:rgba(8,9,11,0.05)!important}
        .dm-item.active{background:rgba(8,9,11,0.085)!important}
        .msg-row{transition:background 0.1s ease;content-visibility:auto;contain-intrinsic-size:auto 64px}
        .msg-row:hover{background:rgba(8,9,11,0.025)}
        .liquid-chat{background:linear-gradient(145deg,rgba(255,255,255,.5),rgba(255,255,255,.26))!important;transform:translateZ(0);contain:layout style}
        .messages-pane{overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scroll-behavior:auto}
        .chat-header,.messages-pane,.composer-area{transition:padding-left .32s cubic-bezier(.22,.8,.22,1)}
        .btn-ctrl{transition:all 0.2s ease}
        .btn-ctrl:hover{transform:scale(1.08)}
        .btn-ctrl:active{transform:scale(0.95)}
        .call-bar{animation:slideUp 0.3s ease}
        .ring{animation:ringPulse 1.5s infinite}
        .glass-panel{background:linear-gradient(145deg,rgba(255,255,255,.76),rgba(255,255,255,.5))!important;backdrop-filter:blur(22px) saturate(130%);-webkit-backdrop-filter:blur(22px) saturate(130%);box-shadow:inset 0 1px rgba(255,255,255,.95), 0 18px 50px rgba(8,9,11,.12)!important}
        .apk-download:hover{background:rgba(8,9,11,0.07)!important;border-color:rgba(8,9,11,0.2)!important}
        .composer-shell:focus-within{border-color:rgba(8,9,11,0.42)!important;box-shadow:0 0 0 3px rgba(8,9,11,0.045)}
        button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid rgba(8,9,11,0.72)!important;outline-offset:2px}
        ::selection{background:#08090b;color:#ffffff}
        @media(max-width:1024px){.liquid-chat{backdrop-filter:blur(14px) saturate(125%)!important;-webkit-backdrop-filter:blur(14px) saturate(125%)!important}.chat-header,.composer-area{backdrop-filter:blur(14px)!important;-webkit-backdrop-filter:blur(14px)!important}}
        @media(max-width:767px){.liquid-chat{backdrop-filter:blur(10px) saturate(115%)!important;-webkit-backdrop-filter:blur(10px) saturate(115%)!important;box-shadow:none!important}.chat-header,.composer-area{backdrop-filter:blur(10px)!important;-webkit-backdrop-filter:blur(10px)!important}.msg-row{content-visibility:visible}}
        @media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
        @media(max-width:767px){.app-sidebar{position:absolute!important;z-index:30;width:100%!important;height:100%}.app-chat{width:100%!important;position:absolute!important;z-index:25;height:100%}.app-serverbar{display:none!important}}
      `}</style>

      {/* Main App Container - Discord-like glass */}
      <div style={{ width:'100vw', height:'100dvh', overflow:'hidden', position:'relative', background:'transparent' }}>

        {/* No server bar - removed */}

        {/* Morphing glass sidebar */}
        {showSidebar && (
          <div style={{ position:isMobile ? 'relative' : 'absolute', left:0, top:0, bottom:0, zIndex:60, width:isMobile ? '100%' : 'auto' }}>
          <MorphSidebar
            isMobile={isMobile}
            user={user}
            friends={friends}
            requests={requests}
            groups={groups}
            activeGroup={activeGroup}
            servers={servers}
            activeServer={activeServer}
            channels={channels}
            channelCategories={channelCategories}
            activeChannel={activeChannel}
            channelPresence={channelPresence}
            serverLookup={serverLookup}
            onDismissServerLookup={() => setServerLookup(null)}
            onJoinServerLookup={joinServerLookup}
            showAiChat={showAiChat}
            selFriend={selFriend}
            showRequests={showRequests}
            notificationsEnabled={notificationsEnabled}
            apkAvailable={apkAvailable}
            onOpenConversations={() => { setShowContacts(false); setSelFriend(null); setActiveGroup(null); setActiveChannel(null); setActiveRoom(null); setShowAiChat(false); setShowRequests(false); if(isMobile) setSidebarView('list'); }}
            onAddFriend={() => setShowSearchModal(true)}
            onOpenAi={openAiChat}
            onOpenContacts={selectContacts}
            onSelectFriend={selectFriend}
            onSelectGroup={selectGroup}
            onCreateGroup={createGroup}
            onSearchEcosystem={searchEcosystem}
            onSelectServer={selectServer}
            onCreateServer={createServer}
            onJoinServer={joinServer}
            onSelectChannel={selectChannel}
            onToggleRequests={() => setShowRequests(!showRequests)}
            onAcceptRequest={acceptReq}
            onRejectRequest={rejectReq}
            onToggleNotifications={toggleNotifications}
            onLogout={doLogout}
            onApkDownload={() => {
              if (!apkAvailable) {
                setToast({ text: 'O APK ainda esta em preparacao. Instale o SDK Android para concluir o build.', type: 'info' });
                setTimeout(() => setToast(null), 5000);
                return;
              }
              const link = document.createElement('a');
              link.href = '/downloads/ChatAAEE.apk';
              link.download = 'ChatAAEE.apk';
              document.body.appendChild(link);
              link.click();
              link.remove();
            }}
            onExpandedChange={setSidebarExpanded}
          />
          </div>
        )}

        {/* Chat area */}
        {showChat && (
          <div className="app-chat liquid-chat" style={{ position:'absolute', inset:0, width:'100%', height:'100%', display:'flex', flexDirection:'column', background:C.bodyBg, color:C.text, minWidth:0, borderRadius:0, overflow:'hidden', border:'none', boxShadow:'none', backdropFilter:'blur(18px) saturate(135%)', WebkitBackdropFilter:'blur(18px) saturate(135%)', zIndex:10 }}>
            {(selFriend || showAiChat || activeGroup || activeChannel || activeServer || showContacts) ? (
              <>
                {/* Chat header */}
                <div className="chat-header" style={{ height:48, padding:`0 16px 0 ${isMobile ? 16 : (sidebarExpanded ? 312 : 96)}px`, borderBottom:'1px solid '+C.glassBorder, display:'flex', alignItems:'center', gap:12, background:C.glass, backdropFilter:'blur(18px)', WebkitBackdropFilter:'blur(18px)', flexShrink:0 }}>
                  {isMobile && <button onClick={() => setSidebarView('list')} style={{ background:'none', border:'none', padding:4, color:C.accent, display:'flex' }}><I.Back /></button>}
                  <Avatar name={showContacts ? 'Contactos' : showAiChat ? 'AI' : activeGroup ? activeGroup.name : activeChannel ? activeChannel.name : activeServer ? activeServer.name : selFriend?.username} isAI={showAiChat} online={selFriend?.online} size={36} />
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600, fontSize:15, color:C.text }}>{activeName}</div>
                    <div style={{ fontSize:11, color: (activeGroup || activeChannel) ? C.textMuted : (showAiChat ? C.green : (selFriend?.online ? C.green : C.textMuted)) }}>
                      {showContacts ? 'Contactos registados' : activeGroup ? `${activeGroup.participant_count} membros` : activeChannel ? activeServer?.name : activeServer ? 'Servidor' : (showAiChat ? 'Online' : (selFriend?.online ? 'Online' : 'Offline'))}
                    </div>
                  </div>
                  {!showAiChat && selFriend && (
                    <div style={{ display:'flex', gap:4 }}>
                      <button onClick={() => startCall('voice')} style={{ width:32, height:32, borderRadius:'50%', background:C.hover, border:'none', cursor:'pointer', color:C.green, display:'flex', alignItems:'center', justifyContent:'center', transition:'background 0.15s' }} title="Chamada de voz"><I.Phone /></button>
                      <button onClick={() => startCall('video')} style={{ width:32, height:32, borderRadius:'50%', background:C.hover, border:'none', cursor:'pointer', color:C.accent, display:'flex', alignItems:'center', justifyContent:'center', transition:'background 0.15s' }} title="Chamada de video"><I.Video /></button>
                      <div style={{ position:'relative', marginLeft:8 }}>
                        <input type="text" placeholder="Buscar" style={{ width:140, padding:'6px 28px 6px 10px', background:C.inputBg, border:'1px solid '+C.glassBorder, borderRadius:6, fontSize:12, color:C.text, outline:'none', fontFamily:'"Segoe UI Variable", "Segoe UI", system-ui, sans-serif' }} />
                        <span style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', color:C.textMuted, display:'flex' }}><I.Search /></span>
                      </div>
                      <button style={{ width:32, height:32, borderRadius:'50%', background:'transparent', border:'none', cursor:'pointer', color:C.textSecondary, display:'flex', alignItems:'center', justifyContent:'center', transition:'background 0.15s' }}><I.More /></button>
                    </div>
                  )}
                  {activeGroup && <div style={{ display:'flex', gap:4 }}><button onClick={() => startRoomCall(`group:${activeGroup.id}`, 'voice', activeGroup.name)} title="Chamada de voz do grupo" style={{ width:32, height:32, borderRadius:'50%', background:C.hover, border:'none', color:C.text, cursor:'pointer', display:'grid', placeItems:'center' }}><I.Phone/></button><button onClick={() => startRoomCall(`group:${activeGroup.id}`, 'video', activeGroup.name)} title="Video chamada do grupo" style={{ width:32, height:32, borderRadius:'50%', background:C.hover, border:'none', color:C.text, cursor:'pointer', display:'grid', placeItems:'center' }}><I.Video/></button></div>}
                  {activeGroup && <GroupSettings group={activeGroup} friends={friends} onAddMember={addGroupMember} onRemoveMember={removeGroupMember} onPromote={promoteGroupAdmin} onDemote={demoteGroupAdmin} onLeave={leaveGroup} onGroupUpdate={setActiveGroup} />}
                  {activeServer && <ServerSettings server={activeServer} friends={friends} onCreateChannel={createChannel} onAddMember={addServerMember} onRemoveMember={removeServerMember} onUpdateRole={updateServerMemberRole} onLeave={leaveServer} onServerUpdate={setActiveServer} onChannelsUpdate={loadChannels} />}
                </div>

                {isContactsView ? (
                  <ContactsPanel onRequestFriend={requestContactFriend} />
                ) : activeRoom && activeChannel ? (
                  <RoomCall inline room={activeRoom.room} callType={activeRoom.callType} title={activeRoom.title} currentUser={user} onEndCall={() => setActiveRoom(null)} />
                ) : isServerOverview ? (
                  <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:24, textAlign:'center' }}>
                    <div style={{ width:72, height:72, borderRadius:22, background:C.inputBg, display:'grid', placeItems:'center', fontSize:30, marginBottom:14 }}>#</div>
                    <strong style={{ fontSize:18 }}>{activeName}</strong>
                    <div style={{ fontSize:12, color:C.textMuted, marginTop:6 }}>{activeServer.description || 'Servidor da comunidade'}</div>
                    <div style={{ fontSize:11, color:C.textMuted, marginTop:10 }}>{channels.length} canais · use a engrenagem para gerir</div>
                  </div>
                ) : (<>
                {/* Messages */}
                <div className="messages-pane" style={{ flex:1, overflowY:'auto', padding:isMobile ? '12px 16px' : `12px 24px 12px ${sidebarExpanded ? 312 : 96}px`, display:'flex', flexDirection:'column', gap:2, background:C.bodyBg }}>
                  <div style={{ textAlign:'center', padding:'16px 0' }}>
                    <div style={{ fontSize:11, color:C.textMuted }}>{todayMZ}</div>
                  </div>

                  {activeMessages.map((msg, idx) => {
                    const isOwn = showAiChat ? msg.role === 'user' : msg.remetente === user?.username;
                    const prev = activeMessages[idx-1];
                    const next = activeMessages[idx+1];
                    const isFirst = !prev || (prev.remetente || prev.role) !== (msg.remetente || msg.role);
                    const isLast = !next || (next.remetente || next.role) !== (msg.remetente || msg.role);
                    const isMedia = ['IMAGEM','AUDIO','VIDEO','ARQUIVO'].includes(msg.tipo);
                    const senderName = showAiChat ? (msg.role === 'user' ? user?.username : 'Thunderbold AI') : msg.remetente;

                    return (
                      <div key={msg.id} className="msg-row" style={{ display:'flex', flexDirection:'row-reverse', gap:12, padding:'4px 8px', borderRadius:8, animation:'fadeUp 0.15s ease', justifyContent: isOwn ? 'flex-end' : 'flex-start' }}>
                        {isOwn ? (
                          isFirst ? (
                            <Avatar name={senderName} size={40} />
                          ) : (
                            <div style={{ width:40, flexShrink:0 }} />
                          )
                        ) : null}
                        <div style={{ flex:1, minWidth:0, display:'flex', flexDirection:'column', alignItems: isOwn ? 'flex-end' : 'flex-start' }}>
                          {isFirst && (
                            <div style={{ display:'flex', alignItems:'baseline', gap:8, marginBottom:2 }}>
                              <span style={{ fontWeight:600, fontSize:14, color:C.text }}>{senderName}</span>
                              <span style={{ fontSize:11, color:C.textMuted }}>Hoje às {ft(msg.enviada_em)}</span>
                            </div>
                          )}
                          {isMedia ? (
                            <div style={{ marginTop:2 }}>{renderMedia(msg)}</div>
                          ) : (
                            <div style={{ fontSize:14, lineHeight:1.5, color:isOwn ? '#ffffff' : C.text, wordBreak:'break-word', whiteSpace:'pre-wrap', background: isOwn ? C.msgSent : C.msgReceived, border:'1px solid '+C.glassBorderLight, padding:'9px 15px', borderRadius: isOwn ? '16px 16px 4px 16px' : '16px 16px 16px 4px', maxWidth:'70%', boxShadow:isOwn ? '0 8px 24px rgba(0,0,0,0.18)' : 'none' }}>
                              {showAiChat ? (msg.content || '') : (msg.conteudo || '')}
                            </div>
                          )}
                          {isLast && isOwn && !showAiChat && (
                            <div style={{ display:'flex', alignItems:'center', gap:3, marginTop:2 }}>
                              <I.DoubleCheck />
                            </div>
                          )}
                        </div>
                        {!isOwn ? (
                          isFirst ? (
                            <Avatar name={senderName} size={40} />
                          ) : (
                            <div style={{ width:40, flexShrink:0 }} />
                          )
                        ) : null}
                      </div>
                    );
                  })}

                  {/* Call message */}
                  {activeCall && !showAiChat && (
                    <div className="msg-row" style={{ display:'flex', gap:12, padding:'4px 8px', borderRadius:8 }}>
                      <div style={{ width:40 }} />
                      <div style={{ flex:1 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:4 }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill={C.green}><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
                          <div>
                            <div style={{ fontWeight:600, fontSize:14, color:C.text }}>Chamada de {activeCall.type === 'video' ? 'video' : 'voz'}</div>
                            <div style={{ fontSize:12, color:C.textMuted }}>A estabelecer ligacao...</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {aiLoading && (
                    <div style={{ display:'flex', flexDirection:'row-reverse', alignItems:'flex-end', gap:10, animation:'fadeUp 0.15s ease', padding:'4px 8px' }}>
                      <div style={{ width:40, flexShrink:0 }} />
                      <div style={{ display:'flex', gap:4, alignItems:'center', padding:'8px 12px' }}>
                        <div style={{ width:6, height:6, borderRadius:'50%', background:C.accent, animation:'typing 1s infinite 0s' }} />
                        <div style={{ width:6, height:6, borderRadius:'50%', background:C.accent, animation:'typing 1s infinite 0.2s' }} />
                        <div style={{ width:6, height:6, borderRadius:'50%', background:C.accent, animation:'typing 1s infinite 0.4s' }} />
                      </div>
                    </div>
                  )}
                  <div ref={msgEndRef} />
                </div>

                {/* Message Input */}
                <div className="composer-area" style={{ padding:`0 16px 8px ${isMobile ? 16 : (sidebarExpanded ? 312 : 96)}px`, borderTop:'1px solid '+C.glassBorder, background:C.glass, backdropFilter:'blur(18px)', WebkitBackdropFilter:'blur(18px)', flexShrink:0 }}>
                  {uploading && (
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8, padding:'4px 0', fontSize:12, color:C.accent, fontWeight:500 }}>
                      <div style={{ width:16, height:16, borderRadius:'50%', border:`2px solid ${C.accent}`, borderTopColor:'transparent', animation:'spin 1s linear infinite' }} />
                      Enviando ficheiro...
                    </div>
                  )}
                  {recording && (
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8, padding:'4px 0', fontSize:12, color:C.danger, fontWeight:600, animation:'fadeUp 0.15s ease' }}>
                      <span style={{ width:8, height:8, borderRadius:'50%', background:C.danger, animation:'pulse 1s infinite' }} />
                      Gravando... {Math.floor(recordTime/60)}:{String(recordTime%60).padStart(2,'0')}
                      <button onClick={stopRecording} style={{ padding:'3px 10px', background:C.danger, color:'#fff', border:'none', borderRadius:6, cursor:'pointer', fontSize:11, fontWeight:600, fontFamily:'"Segoe UI Variable", "Segoe UI", system-ui, sans-serif' }}>Parar</button>
                    </div>
                  )}
                  <div className="composer-shell" style={{ display:'flex', alignItems:'center', gap:8, background:C.inputBg, borderRadius:8, padding:'4px 12px', border:'1px solid '+C.glassBorder }}>
                    <input type="file" id="fi" accept="image/*" style={{ display:'none' }} onChange={e => { handleFileUpload(e.target.files[0], 'IMAGEM'); e.target.value=''; }} />
                    <input type="file" id="fv" accept="video/*" style={{ display:'none' }} onChange={e => { handleFileUpload(e.target.files[0], 'VIDEO'); e.target.value=''; }} />
                    <input type="file" id="fa" accept="audio/*" style={{ display:'none' }} onChange={e => { handleFileUpload(e.target.files[0], 'AUDIO'); e.target.value=''; }} />
                    <input type="file" id="fd" accept=".pdf,.doc,.docx,.txt,.xls,.xlsx,.ppt,.pptx,.zip,.rar" style={{ display:'none' }} onChange={e => { handleFileUpload(e.target.files[0], 'ARQUIVO'); e.target.value=''; }} />

                    {!isEcosystemChat && <button onClick={() => { setAttachOpen(!attachOpen); setExtraPanel(null); }} style={{ width:32, height:32, borderRadius:'50%', background:'transparent', border:'none', cursor:'pointer', color:C.textMuted, display:'flex', alignItems:'center', justifyContent:'center', transition:'color 0.15s' }} onMouseEnter={e => e.currentTarget.style.color = C.text} onMouseLeave={e => e.currentTarget.style.color = C.textMuted}>
                      <I.Attach />
                    </button>}

                    <div style={{ flex:1, position:'relative' }} ref={attachRef}>
                      <input ref={inputRef} value={showAiChat ? aiInput : newMsg}
                        onChange={e => showAiChat ? setAiInput(e.target.value) : setNewMsg(e.target.value)}
                        onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); (showAiChat ? sendToAI : () => sendMsg()); } }}
                        placeholder={`Mensagem @${activeName}`}
                        style={{ width:'100%', border:'none', background:'transparent', fontSize:14, outline:'none', color:C.text, fontFamily:'"Segoe UI Variable", "Segoe UI", system-ui, sans-serif', padding:'8px 0' }} />
                      {attachOpen && !showAiChat && !isEcosystemChat && (
                        <div className="glass-panel" style={{ position:'absolute', bottom:48, left:0, background:C.glass, borderRadius:12, boxShadow:'0 4px 20px rgba(0,0,0,0.12)', border:'1px solid '+C.glassBorder, overflow:'hidden', zIndex:10, minWidth:180, animation:'fadeUp 0.15s ease' }}>
                          <button onClick={() => document.getElementById('fi').click()} style={{ display:'flex', alignItems:'center', gap:10, width:'100%', padding:'10px 14px', background:'transparent', border:'none', color:C.text, cursor:'pointer', fontSize:13, fontFamily:'"Segoe UI Variable", "Segoe UI", system-ui, sans-serif', transition:'background 0.15s' }} onMouseEnter={e => e.currentTarget.style.background = C.hover} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}><I.Image /> Foto</button>
                          <button onClick={() => document.getElementById('fv').click()} style={{ display:'flex', alignItems:'center', gap:10, width:'100%', padding:'10px 14px', background:'transparent', border:'none', color:C.text, cursor:'pointer', fontSize:13, fontFamily:'"Segoe UI Variable", "Segoe UI", system-ui, sans-serif', transition:'background 0.15s' }} onMouseEnter={e => e.currentTarget.style.background = C.hover} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}><I.Video /> Video</button>
                          <button onClick={() => document.getElementById('fa').click()} style={{ display:'flex', alignItems:'center', gap:10, width:'100%', padding:'10px 14px', background:'transparent', border:'none', color:C.text, cursor:'pointer', fontSize:13, fontFamily:'"Segoe UI Variable", "Segoe UI", system-ui, sans-serif', transition:'background 0.15s' }} onMouseEnter={e => e.currentTarget.style.background = C.hover} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}><I.Mic /> Audio</button>
                          <button onClick={() => { document.getElementById('fd').click(); setAttachOpen(false); }} style={{ display:'flex', alignItems:'center', gap:10, width:'100%', padding:'10px 14px', background:'transparent', border:'none', color:C.text, cursor:'pointer', fontSize:13, fontFamily:'"Segoe UI Variable", "Segoe UI", system-ui, sans-serif', borderTop:'1px solid '+C.glassBorder, transition:'background 0.15s' }} onMouseEnter={e => e.currentTarget.style.background = C.hover} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}><I.File /> Documento</button>
                        </div>
                      )}
                    </div>

                    <div style={{ position:'relative', display:'flex', gap:2 }}>
                      <button onClick={() => setExtraPanel(extraPanel === 'gift' ? null : 'gift')} style={{ width:32, height:32, borderRadius:'50%', background:'transparent', border:'none', cursor:'pointer', color:C.textMuted, display:'flex', alignItems:'center', justifyContent:'center', transition:'color 0.15s' }} onMouseEnter={e => e.currentTarget.style.color = C.text} onMouseLeave={e => e.currentTarget.style.color = C.textMuted} title="Presente"><I.Gift /></button>
                      <button onClick={() => setExtraPanel(extraPanel === 'sticker' ? null : 'sticker')} style={{ width:32, height:32, borderRadius:'50%', background:'transparent', border:'none', cursor:'pointer', color:C.textMuted, display:'flex', alignItems:'center', justifyContent:'center', transition:'color 0.15s' }} onMouseEnter={e => e.currentTarget.style.color = C.text} onMouseLeave={e => e.currentTarget.style.color = C.textMuted} title="Sticker"><I.Sticker /></button>
                      {!isEcosystemChat && <button onClick={() => setExtraPanel(extraPanel === 'gif' ? null : 'gif')} style={{ width:32, height:32, borderRadius:'50%', background:'transparent', border:'none', cursor:'pointer', color:C.textMuted, display:'flex', alignItems:'center', justifyContent:'center', transition:'color 0.15s' }} onMouseEnter={e => e.currentTarget.style.color = C.text} onMouseLeave={e => e.currentTarget.style.color = C.textMuted} title="GIF"><I.Gif /></button>}
                      <button onClick={() => setExtraPanel(extraPanel === 'emoji' ? null : 'emoji')} style={{ width:32, height:32, borderRadius:'50%', background:'transparent', border:'none', cursor:'pointer', color:C.textMuted, display:'flex', alignItems:'center', justifyContent:'center', transition:'color 0.15s' }} onMouseEnter={e => e.currentTarget.style.color = C.text} onMouseLeave={e => e.currentTarget.style.color = C.textMuted} title="Emoji"><I.Smile /></button>

                      {extraPanel && !showAiChat && (
                        <div className="glass-panel" style={{ position:'absolute', bottom:42, right:0, width:280, maxHeight:300, overflowY:'auto', background:C.glass, borderRadius:14, boxShadow:'0 12px 40px rgba(15,23,42,0.22)', border:'1px solid '+C.glassBorder, padding:12, zIndex:30 }}>
                          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
                            <strong style={{ fontSize:13, color:C.text }}>{extraPanel === 'emoji' ? 'Emojis' : extraPanel === 'sticker' ? 'Stickers' : extraPanel === 'gif' ? 'GIFs' : 'Presentes'}</strong>
                            <button onClick={() => setExtraPanel(null)} style={{ border:'none', background:'transparent', cursor:'pointer', color:C.textMuted, fontSize:16 }}>✕</button>
                          </div>
                          {extraPanel === 'emoji' && (
                            <div style={{ display:'grid', gridTemplateColumns:'repeat(6, 1fr)', gap:4 }}>
                              {EMOJI_LIST.map(emoji => <button key={emoji} onClick={() => insertText(emoji)} style={{ height:34, border:'none', background:'transparent', fontSize:20, cursor:'pointer', borderRadius:8 }}>{emoji}</button>)}
                            </div>
                          )}
                          {extraPanel === 'sticker' && (
                            <div style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:6 }}>
                              {STICKER_LIST.map(sticker => <button key={sticker} onClick={() => sendExtraText(sticker)} style={{ height:48, border:'none', background:C.inputBg, fontSize:28, cursor:'pointer', borderRadius:10 }}>{sticker}</button>)}
                            </div>
                          )}
                          {extraPanel === 'gif' && (
                            <div style={{ display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:6 }}>
                              {GIF_LIST.map(gif => <button key={gif.name} onClick={() => sendGif(gif)} style={{ border:'none', background:'#08090b', padding:0, borderRadius:10, overflow:'hidden', cursor:'pointer' }}><img src={gif.src} alt={gif.name} style={{ width:'100%', display:'block' }} /></button>)}
                            </div>
                          )}
                          {extraPanel === 'gift' && (
                            <div style={{ display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:6 }}>
                              {GIFT_LIST.map(gift => <button key={gift.name} onClick={() => sendExtraText(`${gift.emoji} ${gift.name}`)} style={{ border:'none', background:C.inputBg, borderRadius:10, padding:'10px 4px', cursor:'pointer', color:C.text, fontSize:11 }}><div style={{ fontSize:26 }}>{gift.emoji}</div>{gift.name}</button>)}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {activeGroup ? (
                      newMsg.trim() ? <button onClick={() => sendMsg()} style={{ width:36, height:36, borderRadius:'50%', background:C.accent, border:'none', color:'#ffffff', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', flexShrink:0 }}><I.Send /></button> : <button onClick={toggleRecording} style={{ width:36, height:36, borderRadius:'50%', background: recording ? C.danger : 'transparent', border:'none', color: recording ? '#fff' : C.textMuted, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', flexShrink:0 }}><I.Mic /></button>
                    ) : isEcosystemChat ? (
                      <button onClick={() => sendMsg()} disabled={!newMsg.trim()} style={{ width:36, height:36, borderRadius:'50%', background: newMsg.trim() ? C.accent : C.hoverBright, border:'none', color:'#ffffff', display:'flex', alignItems:'center', justifyContent:'center', cursor: newMsg.trim() ? 'pointer' : 'default', flexShrink:0, opacity: newMsg.trim() ? 1 : 0.55 }}><I.Send /></button>
                    ) : showAiChat ? (
                      <button onClick={sendToAI} disabled={(!aiInput.trim()) || aiLoading}
                        style={{ width:36, height:36, borderRadius:'50%', background: aiInput.trim() && !aiLoading ? C.accent : C.hoverBright, border:'none', color:'#08090b', display:'flex', alignItems:'center', justifyContent:'center', cursor: aiInput.trim() ? 'pointer' : 'default', flexShrink:0, transition:'background 0.2s' }}>
                        {aiLoading ? <div style={{ width:18, height:18, borderRadius:'50%', border:'2px solid #fff', borderTopColor:'transparent', animation:'spin 1s linear infinite' }} /> : <I.Send />}
                      </button>
                    ) : newMsg.trim() ? (
                      <button onClick={() => sendMsg()} style={{ width:36, height:36, borderRadius:'50%', background:C.accent, border:'none', color:'#ffffff', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', flexShrink:0, boxShadow:'0 2px 8px rgba(255,255,255,0.14)' }}><I.Send /></button>
                    ) : (
                      <button onClick={toggleRecording} style={{ width:36, height:36, borderRadius:'50%', background: recording ? C.danger : 'transparent', border:'none', color: recording ? '#fff' : C.textMuted, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', flexShrink:0, transition:'all 0.2s' }}><I.Mic /></button>
                    )}
                  </div>
                </div>
                </>)}
              </>
            ) : (
              /* Empty state */
              <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
                <p style={{ fontSize:14, color:C.textMuted, textAlign:'center', maxWidth:360, lineHeight:1.5 }}>Envie mensagens, ficheiros, fotos e videos de forma segura e criptografada.</p>
              </div>
            )}
          </div>
        )}
      </div>

      <UpdateBanner />
      {activeRoom && !activeChannel && <RoomCall room={activeRoom.room} callType={activeRoom.callType} title={activeRoom.title} currentUser={user} onEndCall={() => setActiveRoom(null)} />}

      {/* MediaCallRelay - rendered OUTSIDE the container so position:fixed works */}
      {activeCall && (
        <Suspense fallback={null}>
          <MediaCallRelay targetUser={activeCall.user} targetUserId={activeCall.userId} callType={activeCall.type} caller={activeCall.caller} initialStream={activeCall.stream} initialAudioContext={activeCall.audioContext} onEndCall={() => { attention.stopCall(); setActiveCall(null); setCallMinimized(false); }} />
        </Suspense>
      )}

      {/* Search modal */}
      {showSearchModal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.3)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }} onClick={() => setShowSearchModal(false)}>
          <div className="glass-panel" onClick={e => e.stopPropagation()} style={{ background:C.glass, width:'100%', maxWidth:400, borderRadius:16, padding:0, overflow:'hidden', animation:'fadeUp 0.2s ease', boxShadow:'0 10px 40px rgba(0,0,0,0.15)', border:'1px solid '+C.glassBorder }}>
            <div style={{ padding:'16px 20px', borderBottom:'1px solid '+C.glassBorder, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <h3 style={{ margin:0, fontSize:16, fontWeight:600, color:C.text, fontFamily:'"Segoe UI Variable", "Segoe UI", system-ui, sans-serif' }}>Novo contato</h3>
              <button onClick={() => setShowSearchModal(false)} style={{ background:'none', border:'none', cursor:'pointer', color:C.textMuted, padding:4 }}><I.X /></button>
            </div>
            <div style={{ padding:20 }}>
              <div style={{ display:'flex', gap:8 }}>
                <input type="tel" placeholder="Numero de telefone" value={searchPhone} onChange={e => setSearchPhone(e.target.value)}
                  onKeyDown={e => { if(e.key === 'Enter') doSearch(); }}
                  style={{ flex:1, padding:'10px 14px', borderRadius:10, border:'1px solid '+C.glassBorder, outline:'none', fontSize:14, color:C.text, background:C.inputBg, minWidth:0, fontFamily:'"Segoe UI Variable", "Segoe UI", system-ui, sans-serif' }} />
                <button onClick={doSearch} style={{ padding:'0 16px', background:C.accent, color:'#ffffff', border:'none', borderRadius:10, cursor:'pointer', fontWeight:600, fontSize:13, fontFamily:'"Segoe UI Variable", "Segoe UI", system-ui, sans-serif' }}>Buscar</button>
              </div>
              {searchResult?.encontrado && (
                <div style={{ marginTop:16, padding:16, borderRadius:12, background:C.inputBg, animation:'fadeUp 0.2s ease', border:'1px solid '+C.glassBorder }}>
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <Avatar name={searchResult.usuario.username} size={42} />
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600, fontSize:15, color:C.text }}>{searchResult.usuario.username}</div>
                      <div style={{ fontSize:12, color:C.textMuted }}>{searchResult.usuario.telefone}</div>
                    </div>
                  </div>
                  <div style={{ marginTop:12 }}>
                    {searchResult.is_amigo ? <div style={{ color:C.green, fontSize:13, fontWeight:500 }}>Ja e seu amigo</div> :
                     searchResult.solicitacao_enviada ? <div style={{ color:C.textMuted, fontSize:13, fontWeight:500 }}>Solicitacao enviada</div> :
                     <button onClick={sendFriendRequest} style={{ width:'100%', padding:10, background:C.accent, color:'#ffffff', border:'none', borderRadius:10, fontWeight:600, cursor:'pointer', fontSize:14, fontFamily:'"Segoe UI Variable", "Segoe UI", system-ui, sans-serif', boxShadow:'0 2px 8px rgba(255,255,255,0.14)' }}>Enviar solicitacao</button>}
                  </div>
                </div>
              )}
              {searchResult && !searchResult.encontrado && (
                <div style={{ padding:20, textAlign:'center', color:C.textMuted, fontSize:13 }}>Usuario nao encontrado</div>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedMedia && <Suspense fallback={null}><MediaViewer mensagem={selectedMedia} onClose={() => setSelectedMedia(null)} /></Suspense>}

      {messagePopup && (
        <div className="glass-panel" onClick={() => { const friend = friends.find(f => f.conversa_id === messagePopup.conversationId); if(friend) selectFriend(friend); closeMessagePopup(); }} style={{ position:'fixed', top:'max(18px, env(safe-area-inset-top))', right:18, zIndex:6500, width:320, maxWidth:'calc(100vw - 36px)', background:C.glass, borderRadius:14, boxShadow:'0 16px 50px rgba(15,23,42,0.28)', border:'1px solid '+C.glassBorder, padding:'14px 16px', cursor:'pointer', animation:'fadeUp 0.2s ease' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:36, height:36, borderRadius:10, background:C.inputBg, color:C.accent, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}><I.Bell /></div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:13, fontWeight:700, color:C.text, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{messagePopup.sender}</div>
              <div style={{ fontSize:12, color:C.textMuted, marginTop:2 }}>{messagePopup.label}</div>
            </div>
            <button onClick={(e) => { e.stopPropagation(); closeMessagePopup(); }} style={{ border:'none', background:'transparent', color:C.textMuted, cursor:'pointer', fontSize:16 }}>✕</button>
          </div>
        </div>
      )}

      {/* Incoming call popup */}
      {incomingCall && (
        <div style={{ position:'fixed', inset:0, zIndex:6000, background:'rgba(0,0,0,0.3)', display:'flex', alignItems:'center', justifyContent:'center', animation:'fadeUp 0.2s ease' }}>
          <div className="glass-panel" style={{ background:C.glass, borderRadius:20, padding:32, textAlign:'center', width:320, boxShadow:'0 10px 40px rgba(0,0,0,0.15)', border:'1px solid '+C.glassBorder }}>
            <div style={{ width:80, height:80, borderRadius:'50%', background: incomingCall.callType === 'video' ? 'linear-gradient(135deg, #f5f5f5, #8a8a8a)' : 'linear-gradient(135deg, #ffffff, #9a9a9a)', color:'#08090b', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px', boxShadow:'0 4px 20px rgba(255,255,255,0.14)' }}>
              {incomingCall.callType === 'video' ? <I.Video /> : <I.Phone />}
            </div>
            <div style={{ fontSize:20, fontWeight:700, color:C.text, marginBottom:4 }}>{incomingCall.username}</div>
            <div style={{ fontSize:14, color:C.textMuted, marginBottom:24 }}>Chamada {incomingCall.callType === 'video' ? 'de video' : 'de voz'}...</div>
            <div style={{ display:'flex', gap:16, justifyContent:'center' }}>
              <button onClick={rejectIncomingCall} style={{ width:64, height:64, borderRadius:'50%', background:C.danger, border:'none', color:'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', boxShadow:'0 4px 16px rgba(237,66,69,0.4)' }}>
                <I.PhoneEnd />
              </button>
              <button onClick={acceptIncomingCall} style={{ width:64, height:64, borderRadius:'50%', background:C.green, border:'none', color:'#ffffff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', boxShadow:'0 4px 16px rgba(255,255,255,0.22)', animation:'pulse 1.5s infinite' }}>
                <I.Phone />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="glass-panel" onClick={() => { setToast(null); setShowRequests(true); }} style={{ position:'fixed', bottom:20, left:'50%', transform:'translateX(-50%)', zIndex:7000, background:C.glass, borderRadius:12, padding:'12px 20px', boxShadow:'0 4px 20px rgba(0,0,0,0.15)', border:'1px solid '+C.glassBorder, display:'flex', alignItems:'center', gap:10, cursor:'pointer', animation:'fadeUp 0.3s ease', maxWidth:380 }}>
          <div style={{ width:32, height:32, borderRadius:10, background:C.green, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#ffffff"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontWeight:600, fontSize:13, color:C.text }}>{toast.text}</div>
            <div style={{ fontSize:11, color:C.textMuted }}>Toque para ver</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

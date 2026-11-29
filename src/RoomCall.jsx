import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WS_BASE } from './config';
import { MEDIA_TYPE_AUDIO, MEDIA_TYPE_VIDEO, createMediaPacket, formatCallTime, getVideoProfile, readMediaPacket } from './utils/mediaCall';

function drawCover(context, source, width, height) {
  const sw = source.videoWidth || source.width || width;
  const sh = source.videoHeight || source.height || height;
  const scale = Math.max(width / sw, height / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  context.drawImage(source, (width - dw) / 2, (height - dh) / 2, dw, dh);
}

async function decodeJpeg(bytes) {
  const blob = new Blob([bytes], { type: 'image/jpeg' });
  if (typeof createImageBitmap === 'function') return createImageBitmap(blob);
  const url = URL.createObjectURL(blob);
  const image = new Image();
  await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = url; });
  return { image, url };
}

function closeDecoded(decoded) {
  if (decoded?.close) decoded.close();
  if (decoded?.url) URL.revokeObjectURL(decoded.url);
  if (decoded?.image) decoded.image.src = '';
}

export default function RoomCall({ room, callType, title, currentUser, inline = false, onEndCall }) {
  const isVideo = callType === 'video';
  const profile = useMemo(() => getVideoProfile(window.matchMedia('(max-width: 768px)').matches || /Mobi|Android/i.test(navigator.userAgent)), []);
  const [status, setStatus] = useState('connecting');
  const [error, setError] = useState('');
  const [micOn, setMicOn] = useState(true);
  const [videoOn, setVideoOn] = useState(isVideo);
  const [sharing, setSharing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [remoteIds, setRemoteIds] = useState([]);
  const [remoteNames, setRemoteNames] = useState({});
  const [speaking, setSpeaking] = useState({});
  const localRef = useRef(null);
  const gridRef = useRef(null);
  const wsRef = useRef(null);
  const streamRef = useRef(null);
  const displayRef = useRef(null);
  const contextRef = useRef(null);
  const captureRef = useRef(null);
  const playersRef = useRef(new Map());
  const canvasesRef = useRef(new Map());
  const captureCanvasRef = useRef(null);
  const videoTimerRef = useRef(null);
  const callTimerRef = useRef(null);
  const busyRef = useRef(false);
  const speakTimersRef = useRef(new Map());
  const endedRef = useRef(false);
  const videoEnabledRef = useRef(isVideo);
  const onEndRef = useRef(onEndCall);
  useEffect(() => { onEndRef.current = onEndCall; }, [onEndCall]);

  const sendMedia = useCallback((type, payload) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || endedRef.current) return;
    try { ws.send(createMediaPacket(type, payload)); } catch {}
  }, []);

  const ensurePlayer = useCallback((senderId) => {
    if (playersRef.current.has(senderId)) return playersRef.current.get(senderId);
    const context = contextRef.current;
    const player = new AudioWorkletNode(context, 'pcm-player', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [1] });
    player.connect(context.destination);
    playersRef.current.set(senderId, player);
    return player;
  }, []);

  const ensureCanvas = useCallback((senderId) => {
    if (canvasesRef.current.has(senderId)) return canvasesRef.current.get(senderId);
    const box = document.createElement('div');
    box.style.cssText = 'position:relative;background:#111;border-radius:14px;overflow:hidden;min-height:150px;aspect-ratio:4/3';
    const label = document.createElement('div');
    label.textContent = `Participante ${senderId}`;
    label.style.cssText = 'position:absolute;left:8px;bottom:8px;padding:4px 8px;border-radius:7px;background:rgba(0,0,0,.55);color:#fff;font-size:10px;z-index:2';
    const canvas = document.createElement('canvas');
    canvas.width = profile.width;
    canvas.height = profile.height;
    canvas.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
    box.appendChild(canvas);
    box.appendChild(label);
    gridRef.current?.appendChild(box);
    canvasesRef.current.set(senderId, canvas);
    return canvas;
  }, [profile]);

  const markSpeaking = useCallback((senderId, payload) => {
    setRemoteIds(current => current.includes(senderId) ? current : [...current, senderId]);
    const view = new DataView(payload.buffer || payload, payload.byteOffset || 0, payload.byteLength || payload.byteLength);
    let energy = 0;
    const samples = Math.floor(payload.byteLength / 2);
    for (let index = 0; index < samples; index += 4) {
      const sample = view.getInt16(index * 2, true) / 32768;
      energy += sample * sample;
    }
    const rms = Math.sqrt(energy / Math.max(1, Math.ceil(samples / 4)));
    if (rms > 0.008) {
      setSpeaking(current => ({ ...current, [senderId]: true }));
      const previous = speakTimersRef.current.get(senderId);
      if (previous) clearTimeout(previous);
      speakTimersRef.current.set(senderId, setTimeout(() => {
        setSpeaking(current => ({ ...current, [senderId]: false }));
      }, 280));
    }
  }, []);

  const stopVideoCapture = useCallback(() => {
    if (videoTimerRef.current) clearInterval(videoTimerRef.current);
    videoTimerRef.current = null;
  }, []);

  const startVideoCapture = useCallback(() => {
    stopVideoCapture();
    if (!isVideo || !videoEnabledRef.current || endedRef.current) return;
    if (!captureCanvasRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = profile.width;
      canvas.height = profile.height;
      captureCanvasRef.current = canvas;
    }
    const capture = () => {
      const video = localRef.current;
      const canvas = captureCanvasRef.current;
      if (busyRef.current || !video || video.readyState < 2 || endedRef.current || !videoEnabledRef.current) return;
      busyRef.current = true;
      drawCover(canvas.getContext('2d', { alpha: false }), video, canvas.width, canvas.height);
      canvas.toBlob(async blob => {
        try {
          if (blob && !endedRef.current && videoEnabledRef.current) sendMedia(MEDIA_TYPE_VIDEO, new Uint8Array(await blob.arrayBuffer()));
        } catch {} finally { busyRef.current = false; }
      }, 'image/jpeg', profile.quality);
    };
    capture();
    videoTimerRef.current = setInterval(capture, 1000 / profile.fps);
  }, [isVideo, profile, sendMedia, stopVideoCapture]);

  const cleanup = useCallback(() => {
    endedRef.current = true;
    stopVideoCapture();
    if (callTimerRef.current) clearInterval(callTimerRef.current);
    if (wsRef.current) { try { wsRef.current.close(); } catch {} wsRef.current = null; }
    playersRef.current.forEach(player => { try { player.disconnect(); } catch {} });
    playersRef.current.clear();
    speakTimersRef.current.forEach(timer => clearTimeout(timer));
    speakTimersRef.current.clear();
    captureRef.current?.disconnect();
    displayRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current?.getTracks().forEach(track => track.stop());
    contextRef.current?.close().catch(() => {});
  }, [stopVideoCapture]);

  const finish = useCallback(() => {
    if (endedRef.current) return;
    cleanup();
    onEndRef.current?.();
  }, [cleanup]);

  useEffect(() => {
    endedRef.current = false;
    const init = async () => {
      try {
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new Error('Acesso ao microfone/camara requer HTTPS.');
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass || typeof AudioWorkletNode === 'undefined') throw new Error('Este navegador nao suporta audio de chamada.');
        const context = new AudioContextClass({ sampleRate: 16000, latencyHint: 'interactive' });
        contextRef.current = context;
        if (context.state === 'suspended') await context.resume();
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: isVideo ? { width: { ideal: profile.width }, height: { ideal: profile.height }, frameRate: { ideal: profile.fps, max: profile.fps + 4 }, facingMode: 'user' } : false,
        });
        streamRef.current = stream;
        if (localRef.current) { localRef.current.srcObject = stream; localRef.current.play().catch(() => {}); }
        await context.audioWorklet.addModule('/pcm-worklet.js');
        const source = context.createMediaStreamSource(stream);
        const capture = new AudioWorkletNode(context, 'pcm-capture', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
        const silence = context.createGain();
        silence.gain.value = 0;
        source.connect(capture); capture.connect(silence); silence.connect(context.destination);
        captureRef.current = capture;
        capture.port.onmessage = event => sendMedia(MEDIA_TYPE_AUDIO, event.data);
        const token = localStorage.getItem('token');
        const ws = new WebSocket(`${WS_BASE}?token=${encodeURIComponent(token)}&role=voice&room=${encodeURIComponent(room)}`);
        ws.binaryType = 'arraybuffer';
        wsRef.current = ws;
        ws.onopen = () => { setStatus('connected'); startVideoCapture(); };
        ws.onmessage = async event => {
          if (typeof event.data === 'string') {
            try {
              const data = JSON.parse(event.data);
              if (data.type === 'room_members') {
                const others = (data.members || []).filter(member => member.id !== currentUser?.id);
                setRemoteIds(others.map(member => member.id));
                setRemoteNames(Object.fromEntries(others.map(member => [member.id, member.username])));
              } else if (data.type === 'room_presence') {
                if (data.action === 'joined') {
                  setRemoteIds(current => current.includes(data.user_id) ? current : [...current, data.user_id]);
                  setRemoteNames(current => ({ ...current, [data.user_id]: data.username }));
                } else if (data.action === 'left') {
                  setRemoteIds(current => current.filter(id => id !== data.user_id));
                }
              }
            } catch {}
            return;
          }
          try {
            const view = new DataView(event.data);
            const senderId = view.getUint32(0, false);
            if (senderId === undefined || endedRef.current) return;
            const packet = readMediaPacket(event.data.slice(4));
            if (packet.type === MEDIA_TYPE_AUDIO) {
              markSpeaking(senderId, packet.payload);
              ensurePlayer(senderId).port.postMessage(packet.payload.slice().buffer);
              if (context.state === 'suspended') context.resume().catch(() => {});
            } else if (packet.type === MEDIA_TYPE_VIDEO) {
              const canvas = ensureCanvas(senderId);
              const decoded = await decodeJpeg(packet.payload);
              if (!endedRef.current) drawCover(canvas.getContext('2d', { alpha: false }), decoded?.image || decoded, canvas.width, canvas.height);
              closeDecoded(decoded);
            }
          } catch {}
        };
        ws.onerror = () => { if (!endedRef.current) { setError('Erro de ligacao.'); setStatus('error'); } };
        ws.onclose = () => { if (!endedRef.current) { setError('A ligacao da sala foi perdida.'); setStatus('error'); } };
      } catch (error) {
        setError(error.message || 'Nao foi possivel iniciar a chamada.');
        setStatus('error');
      }
    };
    init();
    return cleanup;
  }, [callType, cleanup, currentUser?.id, ensureCanvas, ensurePlayer, finish, isVideo, markSpeaking, profile, room, sendMedia, startVideoCapture]);

  useEffect(() => {
    if (status !== 'connected') return undefined;
    callTimerRef.current = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => clearInterval(callTimerRef.current);
  }, [status]);

  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    streamRef.current?.getAudioTracks().forEach(track => { track.enabled = next; });
    captureRef.current?.port.postMessage({ type: 'mute', muted: !next });
  };

  const toggleVideo = async () => {
    if (sharing) return;
    const next = !videoOn;
    if (next && !streamRef.current?.getVideoTracks().length) {
      try {
        const videoStream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: profile.width }, height: { ideal: profile.height }, facingMode: 'user' } });
        streamRef.current?.addTrack(videoStream.getVideoTracks()[0]);
        if (localRef.current) { localRef.current.srcObject = streamRef.current; localRef.current.play().catch(() => {}); }
      } catch { return; }
    }
    streamRef.current?.getVideoTracks().forEach(track => { track.enabled = next; });
    videoEnabledRef.current = next;
    setVideoOn(next);
    if (next) startVideoCapture(); else stopVideoCapture();
  };

  const toggleShare = async () => {
    if (sharing) {
      displayRef.current?.getTracks().forEach(track => track.stop());
      displayRef.current = null;
      if (localRef.current && streamRef.current) { localRef.current.srcObject = streamRef.current; localRef.current.play().catch(() => {}); }
      setSharing(false);
      return;
    }
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      displayRef.current = display;
      display.getVideoTracks()[0].onended = () => { displayRef.current = null; if (localRef.current && streamRef.current) localRef.current.srcObject = streamRef.current; setSharing(false); };
      if (localRef.current) { localRef.current.srcObject = display; localRef.current.play().catch(() => {}); }
      setSharing(true);
      if (isVideo) startVideoCapture();
    } catch {}
  };

  return (
    <div style={{ position: inline ? 'relative' : 'fixed', inset: inline ? 'auto' : 0, zIndex: inline ? 1 : 8000, background: inline ? 'transparent' : 'rgba(8,9,11,.72)', backdropFilter: inline ? 'none' : 'blur(18px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: inline ? 0 : 20, flex: inline ? 1 : undefined, minHeight: inline ? 0 : undefined }}>
      <style>{`@keyframes voicePulse{0%{box-shadow:0 0 0 0 rgba(8,9,11,.28)}100%{box-shadow:0 0 0 12px rgba(8,9,11,0)}}`}</style>
      <div style={{ width: inline ? '100%' : isVideo ? 'min(980px,100%)' : 'min(520px,100%)', maxHeight: inline ? 'none' : '92dvh', overflow: 'auto', borderRadius: inline ? 0 : 24, background: inline ? 'transparent' : 'rgba(255,255,255,.96)', border: inline ? 'none' : '1px solid rgba(8,9,11,.12)', boxShadow: inline ? 'none' : '0 30px 80px rgba(0,0,0,.3)', padding: inline ? 16 : 18, color: '#08090b' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}><div style={{ flex: 1 }}><strong style={{ fontSize: 16 }}>{title}</strong><div style={{ fontSize: 11, color: 'rgba(8,9,11,.5)', marginTop: 2 }}>{status === 'connected' ? formatCallTime(seconds) : status === 'error' ? error : 'A ligar...'}</div></div><button onClick={finish} aria-label="Terminar chamada" style={{ width: 38, height: 38, borderRadius: '50%', border: 0, background: '#ed4245', color: '#fff', cursor: 'pointer', fontSize: 18 }}>×</button></div>
        {isVideo ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10 }}>
            <div style={{ position: 'relative', background: '#111', borderRadius: 14, overflow: 'hidden', minHeight: 150, aspectRatio: '4/3' }}><video ref={localRef} muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }}/><span style={{ position: 'absolute', left: 8, bottom: 8, padding: '4px 8px', borderRadius: 7, background: 'rgba(0,0,0,.55)', color: '#fff', fontSize: 10 }}>Tu</span></div>
            <div ref={gridRef} style={{ display: 'contents' }}/>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 18, padding: '18px 4px 8px' }}>
            {[{ id: currentUser?.id || 0, username: currentUser?.username || 'Tu' }, ...remoteIds.map(id => ({ id, username: remoteNames[id] || `Participante ${id}` }))].map(person => (
              <div key={person.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, minWidth: 92 }}>
                <div style={{ width: 82, height: 82, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg,#fff,#cfcfd2)', color: '#08090b', fontSize: 28, fontWeight: 750, border: '2px solid rgba(8,9,11,.12)', animation: speaking[person.id] ? 'voicePulse 1s infinite' : 'none' }}>{(person.username || '?').charAt(0).toUpperCase()}</div>
                <span style={{ fontSize: 12, fontWeight: 650 }}>{person.username}</span>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 16 }}>
          <button onClick={toggleMic} style={{ width: 48, height: 48, borderRadius: '50%', border: 0, background: micOn ? 'rgba(8,9,11,.08)' : '#ed4245', color: micOn ? '#08090b' : '#fff', cursor: 'pointer', fontWeight: 700 }}>{micOn ? 'Mic' : 'Off'}</button>
          {isVideo && <button onClick={toggleVideo} style={{ width: 48, height: 48, borderRadius: '50%', border: 0, background: videoOn ? 'rgba(8,9,11,.08)' : '#ed4245', color: videoOn ? '#08090b' : '#fff', cursor: 'pointer', fontWeight: 700 }}>Video</button>}
          {isVideo && <button onClick={toggleShare} style={{ padding: '0 16px', borderRadius: 24, border: 0, background: sharing ? '#08090b' : 'rgba(8,9,11,.08)', color: sharing ? '#fff' : '#08090b', cursor: 'pointer', fontWeight: 650 }}>{sharing ? 'Parar partilha' : 'Partilhar ecrã'}</button>}
        </div>
      </div>
    </div>
  );
}

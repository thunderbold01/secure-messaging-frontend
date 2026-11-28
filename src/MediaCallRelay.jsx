import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WS_BASE } from './config';
import {
  MEDIA_TYPE_AUDIO,
  MEDIA_TYPE_VIDEO,
  createMediaPacket,
  formatCallTime,
  getVideoProfile,
  readMediaPacket,
} from './utils/mediaCall';

const COLORS = {
  background: '#f4f4f5',
  panel: '#ffffff',
  text: '#08090b',
  muted: 'rgba(8,9,11,0.56)',
  green: '#08090b',
  blue: '#08090b',
  danger: '#ed4245',
};

function Icon({ name, size = 22 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };
  if (name === 'mic') {
    return <svg {...common}><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg>;
  }
  if (name === 'mic-off') {
    return <svg {...common}><path d="M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V4a3 3 0 0 0-5.9-.6M17 16.9A7 7 0 0 1 5 12v-2M12 19v3M8 22h8M3 3l18 18"/></svg>;
  }
  if (name === 'video') {
    return <svg {...common}><rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-3v10l-6-3"/></svg>;
  }
  if (name === 'video-off') {
    return <svg {...common}><path d="m16 10 6-3v10l-6-3M10 5H5a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h5M3 3l18 18"/></svg>;
  }
  if (name === 'switch') {
    return <svg {...common}><path d="M20 7h-9a5 5 0 0 0-5 5v1M17 4l3 3-3 3M4 17h9a5 5 0 0 0 5-5v-1M7 20l-3-3 3-3"/></svg>;
  }
  return <svg {...common}><path d="M10.7 13.3a16 16 0 0 0 3.4 2.6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.8.7a2 2 0 0 1 1.7 2v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9"/><path d="m3 3 18 18"/></svg>;
}

function ControlButton({ label, active = true, danger = false, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      style={{
        width: 52,
        height: 52,
        borderRadius: '50%',
        border: 'none',
        cursor: 'pointer',
        display: 'grid',
        placeItems: 'center',
        color: '#fff',
        background: danger ? COLORS.danger : active ? 'rgba(255,255,255,0.16)' : 'rgba(237,66,69,0.24)',
        boxShadow: danger ? '0 8px 24px rgba(237,66,69,0.32)' : 'none',
        transition: 'transform 0.15s ease, background 0.15s ease',
      }}
      onPointerDown={(event) => { event.currentTarget.style.transform = 'scale(0.94)'; }}
      onPointerUp={(event) => { event.currentTarget.style.transform = 'scale(1)'; }}
      onPointerLeave={(event) => { event.currentTarget.style.transform = 'scale(1)'; }}
    >
      {children}
    </button>
  );
}

function drawCover(context, source, width, height) {
  const sourceWidth = source.videoWidth || source.width || width;
  const sourceHeight = source.videoHeight || source.height || height;
  const sourceRatio = sourceWidth / sourceHeight;
  const targetRatio = width / height;
  let sx = 0;
  let sy = 0;
  let sw = sourceWidth;
  let sh = sourceHeight;
  if (sourceRatio > targetRatio) {
    sw = sourceHeight * targetRatio;
    sx = (sourceWidth - sw) / 2;
  } else {
    sh = sourceWidth / targetRatio;
    sy = (sourceHeight - sh) / 2;
  }
  context.drawImage(source, sx, sy, sw, sh, 0, 0, width, height);
}

async function decodeJpeg(bytes) {
  const blob = new Blob([bytes], { type: 'image/jpeg' });
  if (typeof createImageBitmap === 'function') {
    return { resource: await createImageBitmap(blob), close: () => {} };
  }
  const url = URL.createObjectURL(blob);
  const image = new Image();
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
    image.src = url;
  });
  return {
    resource: image,
    close: () => URL.revokeObjectURL(url),
  };
}

export default function MediaCallRelay({
  targetUser,
  targetUserId,
  callType,
  caller,
  initialStream = null,
  initialAudioContext = null,
  onEndCall,
}) {
  const isVideoCall = callType === 'video';
  const isMobile = useMemo(() => (
    window.matchMedia('(max-width: 768px)').matches || /Mobi|Android/i.test(navigator.userAgent)
  ), []);
  const profile = useMemo(() => getVideoProfile(isMobile), [isMobile]);
  const [status, setStatus] = useState('calling');
  const [errorMsg, setErrorMsg] = useState('');
  const [micOn, setMicOn] = useState(true);
  const [videoOn, setVideoOn] = useState(isVideoCall);
  const [callSeconds, setCallSeconds] = useState(0);
  const [switchingCamera, setSwitchingCamera] = useState(false);

  const rootRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteCanvasRef = useRef(null);
  const wsRef = useRef(null);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const captureNodeRef = useRef(null);
  const playerNodeRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const silenceGainRef = useRef(null);
  const captureCanvasRef = useRef(null);
  const videoTimerRef = useRef(null);
  const callTimerRef = useRef(null);
  const ringTimeoutRef = useRef(null);
  const statsTimerRef = useRef(null);
  const videoCaptureBusyRef = useRef(false);
  const videoDecodeBusyRef = useRef(false);
  const videoEnabledRef = useRef(isVideoCall);
  const facingModeRef = useRef('user');
  const mountedRef = useRef(true);
  const endedRef = useRef(false);
  const statusRef = useRef('calling');
  const onEndCallRef = useRef(onEndCall);
  const countersRef = useRef({ sentAudio: 0, receivedAudio: 0, sentVideo: 0, receivedVideo: 0 });
  useEffect(() => {
    onEndCallRef.current = onEndCall;
  }, [onEndCall]);

  const setStatusSafe = useCallback((next) => {
    statusRef.current = next;
    if (mountedRef.current) setStatus(next);
  }, []);

  const publishStats = useCallback(() => {
    if (!rootRef.current) return;
    const stats = countersRef.current;
    rootRef.current.dataset.sentAudio = String(stats.sentAudio);
    rootRef.current.dataset.receivedAudio = String(stats.receivedAudio);
    rootRef.current.dataset.sentVideo = String(stats.sentVideo);
    rootRef.current.dataset.receivedVideo = String(stats.receivedVideo);
  }, []);

  const sendMedia = useCallback((type, payload) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || endedRef.current) return;
    try {
      ws.send(createMediaPacket(type, payload));
      if (type === MEDIA_TYPE_AUDIO) countersRef.current.sentAudio++;
      if (type === MEDIA_TYPE_VIDEO) countersRef.current.sentVideo++;
    } catch (error) {
      console.debug('[MediaCallRelay] media send ignored', error?.message || error);
    }
  }, []);

  const stopVideoCapture = useCallback(() => {
    if (videoTimerRef.current) {
      clearInterval(videoTimerRef.current);
      videoTimerRef.current = null;
    }
  }, []);

  const startVideoCapture = useCallback(() => {
    stopVideoCapture();
    if (!isVideoCall || !videoEnabledRef.current || endedRef.current) return;
    if (!captureCanvasRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = profile.width;
      canvas.height = profile.height;
      captureCanvasRef.current = canvas;
    }

    const capture = () => {
      const video = localVideoRef.current;
      const canvas = captureCanvasRef.current;
      const ws = wsRef.current;
      if (
        videoCaptureBusyRef.current
        || !video
        || video.readyState < 2
        || !canvas
        || !ws
        || ws.readyState !== WebSocket.OPEN
        || !videoEnabledRef.current
        || endedRef.current
      ) return;

      videoCaptureBusyRef.current = true;
      const context = canvas.getContext('2d', { alpha: false });
      drawCover(context, video, profile.width, profile.height);
      canvas.toBlob(async (blob) => {
        try {
          if (!blob || endedRef.current || !videoEnabledRef.current) return;
          const buffer = await blob.arrayBuffer();
          sendMedia(MEDIA_TYPE_VIDEO, new Uint8Array(buffer));
        } catch (error) {
          console.debug('[MediaCallRelay] video capture ignored', error?.message || error);
        } finally {
          videoCaptureBusyRef.current = false;
        }
      }, 'image/jpeg', profile.quality);
    };

    capture();
    videoTimerRef.current = setInterval(capture, 1000 / profile.fps);
  }, [isVideoCall, profile, sendMedia, stopVideoCapture]);

  const markConnected = useCallback(() => {
    if (endedRef.current || statusRef.current === 'connected') return;
    if (ringTimeoutRef.current) {
      clearTimeout(ringTimeoutRef.current);
      ringTimeoutRef.current = null;
    }
    setErrorMsg('');
    setStatusSafe('connected');
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'audio_start', target_user_id: targetUserId }));
    }
    audioContextRef.current?.resume().catch(() => {});
    startVideoCapture();
    console.debug('[MediaCallRelay] connected', { callType, targetUserId, profile });
  }, [callType, profile, setStatusSafe, startVideoCapture, targetUserId]);

  const cleanup = useCallback(() => {
    stopVideoCapture();
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }
    if (ringTimeoutRef.current) {
      clearTimeout(ringTimeoutRef.current);
      ringTimeoutRef.current = null;
    }
    if (statsTimerRef.current) {
      clearInterval(statsTimerRef.current);
      statsTimerRef.current = null;
    }
    if (captureNodeRef.current) {
      try { captureNodeRef.current.port.onmessage = null; captureNodeRef.current.disconnect(); } catch { /* best-effort cleanup */ }
      captureNodeRef.current = null;
    }
    if (playerNodeRef.current) {
      try { playerNodeRef.current.port.onmessage = null; playerNodeRef.current.disconnect(); } catch { /* best-effort cleanup */ }
      playerNodeRef.current = null;
    }
    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.disconnect(); } catch { /* best-effort cleanup */ }
      sourceNodeRef.current = null;
    }
    if (silenceGainRef.current) {
      try { silenceGainRef.current.disconnect(); } catch { /* best-effort cleanup */ }
      silenceGainRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => { try { track.stop(); } catch { /* best-effort cleanup */ } });
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      const context = audioContextRef.current;
      audioContextRef.current = null;
      if (context.state !== 'closed') context.close().catch(() => {});
    }
    if (wsRef.current) {
      try { wsRef.current.onclose = null; wsRef.current.close(); } catch { /* best-effort cleanup */ }
      wsRef.current = null;
    }
  }, [stopVideoCapture]);

  const finishCall = useCallback((notify = true) => {
    if (endedRef.current) return;
    endedRef.current = true;
    const ws = wsRef.current;
    if (notify && ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify({ type: 'audio_stop', target_user_id: targetUserId }));
        ws.send(JSON.stringify({ type: 'call_end', target_user_id: targetUserId }));
      } catch { /* best-effort cleanup */ }
    }
    cleanup();
    if (mountedRef.current) onEndCallRef.current?.();
  }, [cleanup, targetUserId]);

  useEffect(() => {
    mountedRef.current = true;
    endedRef.current = false;
    statusRef.current = 'calling';
    countersRef.current = { sentAudio: 0, receivedAudio: 0, sentVideo: 0, receivedVideo: 0 };
    statsTimerRef.current = setInterval(publishStats, 500);
    publishStats();

    const init = async () => {
      try {
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
          throw new Error('Acesso ao microfone/camara requer HTTPS.');
        }
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) throw new Error('Este navegador nao suporta audio de chamada.');
        if (typeof AudioWorkletNode === 'undefined') throw new Error('Este navegador nao suporta AudioWorklet.');

        let context = initialAudioContext;
        if (!context) {
          context = new AudioContextClass({ sampleRate: 16000, latencyHint: 'interactive' });
        }
        audioContextRef.current = context;
        if (context.state === 'suspended') await context.resume();

        let stream = initialStream;
        if (!stream) {
          const audioConstraints = {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          };
          const videoConstraints = isVideoCall ? {
            width: { ideal: profile.width },
            height: { ideal: profile.height },
            frameRate: { ideal: profile.fps, max: profile.fps + 4 },
            facingMode: 'user',
          } : false;
          try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: videoConstraints });
          } catch (error) {
            if (!isVideoCall || error.name === 'NotAllowedError' || error.name === 'NotFoundError') throw error;
            stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: true });
          }
        }
        if (!mountedRef.current || endedRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (localVideoRef.current && isVideoCall) {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.play().catch(() => {});
        }

        await context.audioWorklet.addModule('/pcm-worklet.js');
        if (!mountedRef.current || endedRef.current) return;

        const source = context.createMediaStreamSource(stream);
        const capture = new AudioWorkletNode(context, 'pcm-capture', {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          outputChannelCount: [1],
        });
        const silence = context.createGain();
        silence.gain.value = 0;
        const player = new AudioWorkletNode(context, 'pcm-player', {
          numberOfInputs: 0,
          numberOfOutputs: 1,
          outputChannelCount: [1],
        });
        source.connect(capture);
        capture.connect(silence);
        silence.connect(context.destination);
        player.connect(context.destination);
        sourceNodeRef.current = source;
        captureNodeRef.current = capture;
        silenceGainRef.current = silence;
        playerNodeRef.current = player;

        capture.port.onmessage = (event) => {
          if (mountedRef.current && !endedRef.current) {
            sendMedia(MEDIA_TYPE_AUDIO, event.data);
          }
        };
        player.port.onmessage = () => {};

        const token = localStorage.getItem('token');
        const ws = new WebSocket(`${WS_BASE}?token=${encodeURIComponent(token)}&role=voice`);
        ws.binaryType = 'arraybuffer';
        wsRef.current = ws;

        const handleVideoFrame = async (bytes) => {
          if (videoDecodeBusyRef.current || !remoteCanvasRef.current || endedRef.current) return;
          videoDecodeBusyRef.current = true;
          let decoded = null;
          try {
            decoded = await decodeJpeg(bytes);
            if (!mountedRef.current || endedRef.current || !remoteCanvasRef.current) return;
            const canvas = remoteCanvasRef.current;
            const context2d = canvas.getContext('2d', { alpha: false });
            drawCover(context2d, decoded.resource, canvas.width, canvas.height);
            countersRef.current.receivedVideo++;
          } catch (error) {
            console.debug('[MediaCallRelay] video frame ignored', error?.message || error);
          } finally {
            if (decoded?.resource.close) decoded.resource.close();
            decoded?.close?.();
            videoDecodeBusyRef.current = false;
          }
        };

        ws.onopen = () => {
          if (caller) {
            ws.send(JSON.stringify({ type: 'call_request', target_user_id: targetUserId, call_type: callType }));
          } else {
            ws.send(JSON.stringify({ type: 'call_accept', target_user_id: targetUserId }));
          }
          ws.send(JSON.stringify({ type: 'audio_start', target_user_id: targetUserId }));
          if (!caller) setStatusSafe('connecting');
        };

        ws.onmessage = (event) => {
          if (typeof event.data === 'string') {
            let data;
            try { data = JSON.parse(event.data); } catch { return; }
            if (data.type === 'call_sent') {
              setStatusSafe('ringing');
            } else if (data.type === 'call_accept' || data.type === 'audio_started') {
              markConnected();
            } else if (data.type === 'call_reject') {
              setErrorMsg('Chamada recusada');
              setStatusSafe('rejected');
              setTimeout(() => finishCall(false), 1600);
            } else if (data.type === 'call_end') {
              finishCall(false);
            }
            return;
          }

          try {
            const packet = readMediaPacket(event.data);
            if (packet.type === MEDIA_TYPE_AUDIO) {
              const copy = packet.payload.slice().buffer;
              player.port.postMessage(copy);
              countersRef.current.receivedAudio++;
              if (context.state === 'suspended') context.resume().catch(() => {});
            } else if (packet.type === MEDIA_TYPE_VIDEO) {
              handleVideoFrame(packet.payload);
            }
          } catch (error) {
            console.debug('[MediaCallRelay] incoming frame ignored', error?.message || error);
          }
        };

        ws.onerror = () => {
          if (!endedRef.current && mountedRef.current) {
            setErrorMsg('Erro de ligacao. Tente novamente.');
            setStatusSafe('error');
          }
        };

        ws.onclose = () => {
          if (!endedRef.current && mountedRef.current) {
            setErrorMsg('A ligacao da chamada foi perdida.');
            setStatusSafe('error');
            setTimeout(() => finishCall(false), 1800);
          }
        };

        if (caller) {
          ringTimeoutRef.current = setTimeout(() => {
            if (!endedRef.current && statusRef.current !== 'connected') {
              setErrorMsg('Chamada nao atendida');
              setStatusSafe('error');
              finishCall(true);
            }
          }, 45000);
        }
      } catch (error) {
        if (!mountedRef.current || endedRef.current) return;
        let message = error?.message || 'Nao foi possivel iniciar a chamada.';
        if (error.name === 'NotAllowedError') message = 'Permissao de microfone/camara negada';
        else if (error.name === 'NotFoundError') message = 'Microfone/camara nao encontrado';
        else if (error.name === 'NotReadableError') message = 'Microfone/camara ocupado por outra aplicacao';
        setErrorMsg(message);
        setStatusSafe('error');
        setTimeout(() => finishCall(false), 4000);
      }
    };

    init();
    return () => {
      mountedRef.current = false;
      cleanup();
    };
  }, [
    callType,
    caller,
    cleanup,
    finishCall,
    initialAudioContext,
    initialStream,
    isVideoCall,
    markConnected,
    profile,
    publishStats,
    sendMedia,
    setStatusSafe,
    targetUserId,
  ]);

  useEffect(() => {
    if (status !== 'connected') return undefined;
    callTimerRef.current = setInterval(() => setCallSeconds((seconds) => seconds + 1), 1000);
    return () => {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
        callTimerRef.current = null;
      }
    };
  }, [status]);

  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    streamRef.current?.getAudioTracks().forEach((track) => { track.enabled = next; });
    captureNodeRef.current?.port.postMessage({ type: 'mute', muted: !next });
  };

  const toggleVideo = () => {
    const next = !videoOn;
    setVideoOn(next);
    videoEnabledRef.current = next;
    streamRef.current?.getVideoTracks().forEach((track) => { track.enabled = next; });
    if (next) startVideoCapture();
    else stopVideoCapture();
  };

  const switchCamera = async () => {
    if (!isVideoCall || switchingCamera || !streamRef.current) return;
    setSwitchingCamera(true);
    try {
      const nextFacing = facingModeRef.current === 'user' ? 'environment' : 'user';
      const replacement = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: nextFacing },
          width: { ideal: profile.width },
          height: { ideal: profile.height },
          frameRate: { ideal: profile.fps, max: profile.fps + 4 },
        },
      });
      const nextTrack = replacement.getVideoTracks()[0];
      const previousTrack = streamRef.current.getVideoTracks()[0];
      if (previousTrack) {
        streamRef.current.removeTrack(previousTrack);
        previousTrack.stop();
      }
      streamRef.current.addTrack(nextTrack);
      facingModeRef.current = nextFacing;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = streamRef.current;
        localVideoRef.current.play().catch(() => {});
      }
    } catch {
      setErrorMsg('Nao foi possivel trocar de camara');
    } finally {
      setSwitchingCamera(false);
    }
  };

  const statusText = status === 'connected'
    ? formatCallTime(callSeconds)
    : status === 'calling'
      ? 'A ligar...'
      : status === 'ringing'
        ? 'A tocar...'
        : status === 'connecting'
          ? 'A estabelecer ligacao...'
          : status === 'rejected'
            ? 'Chamada recusada'
            : errorMsg || 'Ligacao terminada';

  const initial = (targetUser || '?').charAt(0).toUpperCase();

  return (
    <div
      ref={rootRef}
      data-call-status={status}
      data-call-type={callType}
      data-sent-audio="0"
      data-received-audio="0"
      data-sent-video="0"
      data-received-video="0"
      onPointerDown={() => audioContextRef.current?.resume().catch(() => {})}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 5000,
        background: COLORS.background,
        color: COLORS.text,
        fontFamily: '"Segoe UI Variable", "Segoe UI", system-ui, sans-serif',
        overflow: 'hidden',
        touchAction: 'manipulation',
      }}
    >
      {isVideoCall && (
        <>
          <canvas
            ref={remoteCanvasRef}
            width={profile.width}
            height={profile.height}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', background: '#080d16' }}
          />
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            style={{
              position: 'absolute',
              top: 'max(18px, env(safe-area-inset-top))',
              right: 18,
              width: isMobile ? 104 : 148,
              height: isMobile ? 148 : 104,
              objectFit: 'cover',
              borderRadius: 16,
              border: '1px solid rgba(255,255,255,0.2)',
              background: '#111c2e',
              boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
              transform: 'scaleX(-1)',
            }}
          />
        </>
      )}

      {!isVideoCall && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
          <div style={{ textAlign: 'center', padding: 24 }}>
            <div style={{
              width: 112,
              height: 112,
              borderRadius: '50%',
              margin: '0 auto 22px',
              display: 'grid',
              placeItems: 'center',
              fontSize: 42,
              fontWeight: 700,
              background: `linear-gradient(135deg, #ffffff, #bdbdbd)`,
              boxShadow: '0 18px 50px rgba(8,9,11,0.12)',
            }}>{initial}</div>
            <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>{targetUser}</div>
            <div style={{ fontSize: 14, color: status === 'connected' ? COLORS.green : COLORS.muted, fontVariantNumeric: 'tabular-nums' }}>
              {statusText}
            </div>
          </div>
        </div>
      )}

      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        padding: 'max(22px, env(safe-area-inset-top)) 22px 54px',
        background: 'linear-gradient(to bottom, rgba(3,7,18,0.78), rgba(3,7,18,0))',
        pointerEvents: 'none',
      }}>
        <div style={{ fontSize: 20, fontWeight: 700 }}>{targetUser}</div>
        <div style={{ fontSize: 13, color: status === 'connected' ? (isVideoCall ? '#f5f5f5' : '#08090b') : (isVideoCall ? 'rgba(248,250,252,0.62)' : COLORS.muted), marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
          {isVideoCall ? `${statusText} · ${profile.width}×${profile.height}` : statusText}
        </div>
      </div>

      {status === 'error' && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          maxWidth: 320,
          width: 'calc(100% - 48px)',
          padding: '18px 20px',
          borderRadius: 16,
          background: 'rgba(17,28,46,0.94)',
          border: '1px solid rgba(237,66,69,0.35)',
          textAlign: 'center',
          zIndex: 4,
        }}>
          <div style={{ color: '#fca5a5', fontSize: 14, lineHeight: 1.5 }}>{errorMsg}</div>
          <button type="button" onClick={() => finishCall(true)} style={{ marginTop: 14, border: 'none', borderRadius: 10, padding: '9px 16px', background: COLORS.danger, color: '#fff', cursor: 'pointer' }}>Fechar</button>
        </div>
      )}

      <div style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        padding: '54px 18px max(24px, env(safe-area-inset-bottom))',
        background: 'linear-gradient(to top, rgba(3,7,18,0.86), rgba(3,7,18,0))',
        display: 'flex',
        justifyContent: 'center',
        gap: 12,
        zIndex: 3,
      }}>
        <ControlButton label={micOn ? 'Silenciar microfone' : 'Ativar microfone'} active={micOn} onClick={toggleMic}>
          <Icon name={micOn ? 'mic' : 'mic-off'} />
        </ControlButton>
        {isVideoCall && (
          <>
            <ControlButton label={videoOn ? 'Desligar camera' : 'Ligar camera'} active={videoOn} onClick={toggleVideo}>
              <Icon name={videoOn ? 'video' : 'video-off'} />
            </ControlButton>
            <ControlButton label="Trocar de camera" onClick={switchCamera} active={!switchingCamera}>
              <Icon name="switch" />
            </ControlButton>
          </>
        )}
        <ControlButton label="Encerrar chamada" danger onClick={() => finishCall(true)}>
          <Icon name="end" />
        </ControlButton>
      </div>
    </div>
  );
}

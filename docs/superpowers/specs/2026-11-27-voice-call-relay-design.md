# Media Call Relay Design

## Intent
Make voice and video calls connect and carry media in both directions on the existing HTTPS/WebSocket service, especially on mobile browsers.

## Goals
- A caller can start a voice or video call; the callee can accept or reject it.
- Both sides can capture, send, receive and play mono speech audio.
- Video uses same-origin canvas JPEG frames at mobile-friendly resolution and frame rate.
- Media frames never reach the application's global JSON WebSocket.
- Audio uses about 32 KB/s per direction (16 kHz, mono, signed 16-bit PCM).
- Microphone/camera controls, call timer, end call, permission errors and ring timeout work on desktop and mobile browsers.
- Existing message realtime events continue to work.

## Non-goals
- No new TURN deployment or public UDP ports.
- No group calls, recording, screen sharing, or end-to-end media encryption.
- No redesign of the login animation in this change.
- The legacy `WebRTCCall.jsx` remains in the repository but is not used for new calls because its ICE path has no reachable TURN.

## Constraints
- Production URL: `https://chat.aaee.duckdns.org:8011/chat`.
- Browser access requires HTTPS and a user gesture for microphone/camera/AudioContext.
- Nginx already proxies `/ws/` and serves same-origin files from the Vite `public` directory.
- Binary media protocol: first byte `1` = PCM audio, first byte `2` = JPEG video.
- Maximum relayed binary frame: 262,144 bytes.
- The repository contains unrelated uncommitted work; do not create a commit that mixes it with this change.

## Approaches considered
1. **WebRTC with a reachable TURN server:** best peer-to-peer quality, but rejected because local TURN ports are not exposed and public TURN services were unreachable.
2. **PCM audio + JPEG video relay over the existing WebSocket (chosen):** works through the already functioning HTTPS proxy, has predictable mobile behavior, and requires no extra ports. Trade-off: media is encrypted in transit by WSS but is not end-to-end encrypted, and video quality is below native WebRTC.
3. **Dedicated SFU/media server:** supports scale and advanced codecs, but is unnecessary infrastructure for one-to-one calls.

## Architecture
- Extend `CallConsumer` with an optional `role=voice` query parameter. Media sockets join `voice_user_<id>` in addition to the normal user group.
- `audio_start` binds the sender to a target user. Binary frames are accepted only from media sockets, limited to 262,144 bytes, and forwarded only to the target's media group.
- `call_request` still reaches the callee's global socket so the existing incoming-call modal appears. Media `call_accept`, `call_reject` and `call_end` also reach the caller's media socket.
- Add `MediaCallRelay.jsx`, loaded only when a call is active; it handles both voice and video.
- A same-origin AudioWorklet (`/pcm-worklet.js`) captures 20 ms audio frames, downsamples to 16 kHz, converts to little-endian Int16, and plays received PCM through a bounded queue.
- Video is captured with `canvas.toBlob('image/jpeg')`: 320×240 at 8 fps on mobile, 480×360 at 12 fps on desktop. Decoding drops frames while busy to avoid growing latency.
- The capture path is not connected audibly to the destination, preventing self-monitoring and echo.

## Success checks
- Django consumer tests prove binary isolation, signaling, size limits and preserved realtime events.
- Node tests prove PCM frame size, sample conversion, downsampling and bounded playback.
- Production build and backend checks pass.
- Two authenticated WebSocket clients exchange binary media; browser voice and video calls reach `connected` and log sent/received audio/video frames.

# Media Call Relay Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make one-to-one voice and video calls connect and exchange media through the existing secure WebSocket without TURN.

**Architecture:** Extend the current Channels consumer with isolated media groups and binary forwarding. Add a lazy media-call React component using same-origin AudioWorklets for 16 kHz mono audio and canvas JPEG frames for mobile-friendly video.

**Tech Stack:** Django, Channels, Daphne, React, Vite, Web Audio API, AudioWorklet, Canvas, Node built-in tests.

**Spec:** `docs/superpowers/specs/2026-11-27-voice-call-relay-design.md`

## Global Constraints
- Production URL: `https://chat.aaee.duckdns.org:8011/chat`.
- Audio format: mono, 16,000 Hz, signed 16-bit little-endian PCM, 320 samples per 20 ms frame.
- Video format: JPEG, 320×240 at 8 fps on mobile or 480×360 at 12 fps on desktop.
- Binary protocol: first byte `1` = PCM audio, first byte `2` = JPEG video.
- Maximum relayed binary frame: 262,144 bytes.
- Media sockets use `role=voice`; global application sockets must never receive binary media.
- Microphone/camera capture and AudioContext startup must remain inside the call button's user-gesture flow.
- Do not commit unrelated existing changes.

## Review Focus
- A second global socket for the same user must not break call delivery or receive binary frames; covered by Task 1 isolation tests.
- Malformed JSON and oversized binary input must not terminate a socket; covered by Task 1 validation tests.
- A 44.1/48 kHz microphone must still produce exactly 320-sample, 20 ms frames; covered by Task 2 downsampling tests.
- Slow playback or video decoding must not create growing latency; covered by Task 2 bounded-queue test and Task 3 busy-frame dropping.
- Denied media permission, rejected calls, ring timeout and remote hang-up must clean up all media resources; covered by Task 3 browser checks.

---

### Task 1: Authenticated binary media relay

**Files:**
- Create: `api/test_consumers.py`
- Modify: `api/consumers.py`

**Interfaces:**
- Consumes: existing token authentication and `CallConsumer` WebSocket route.
- Produces: `role=voice`, `audio_start`, `audio_stop`, binary `bytes_data` up to 262,144 bytes, media-only target groups, and preserved JSON signaling.

- [ ] Write failing `TransactionTestCase` tests using `WebsocketCommunicator`:
  - `test_voice_audio_reaches_only_target_voice_socket`
  - `test_voice_accept_reaches_caller_voice_socket`
  - `test_voice_call_request_reaches_callee_global_socket`
  - `test_oversized_audio_frame_is_ignored`
  - `test_malformed_json_does_not_close_socket`
  - `test_realtime_event_is_still_forwarded`
- [ ] Run `python manage.py test api.test_consumers -v 2` and confirm failures are caused by missing binary/role behavior.
- [ ] Implement role parsing, separate media group membership, validated media binding/forwarding, media-aware signaling, and restore `realtime_event`.
- [ ] Run `python manage.py test api.test_consumers -v 2` and the full backend test suite; require all green.

### Task 2: PCM AudioWorklet capture and playback

**Files:**
- Create: `public/pcm-worklet.js`
- Create: `tests/pcm-worklet.test.js`

**Interfaces:**
- Produces: `pcm-capture` and `pcm-player` AudioWorklet processors.
- Capture messages: `ArrayBuffer` containing 320 little-endian Int16 samples.
- Player messages: `ArrayBuffer` containing little-endian Int16 samples; output is mono Float32 at the AudioContext rate.

- [ ] Write Node tests that execute the real worklet in a VM with only the browser processor API stubbed:
  - 320 input samples at 16 kHz produce one 640-byte frame with hand-checked sample values.
  - 960 input samples at 48 kHz produce one 320-sample frame.
  - player converts Int16 `0`, `16384`, `32767`, `-32768` to expected Float32 values.
  - player drops old frames when queued audio exceeds ten frames.
- [ ] Run `node --test tests/pcm-worklet.test.js` and confirm the missing worklet causes the expected failure.
- [ ] Implement capture/downsample/Int16 conversion and bounded playback queue in `public/pcm-worklet.js`.
- [ ] Run `node --test tests/pcm-worklet.test.js`; require all green.

### Task 3: Media call component and App integration

**Files:**
- Create: `src/MediaCallRelay.jsx`
- Modify: `src/App.jsx:1-10`
- Modify: `src/App.jsx:1078-1085`

**Interfaces:**
- Consumes: `WS_BASE`, `targetUser`, `targetUserId`, `callType`, `caller`, `onEndCall`.
- Uses: `/pcm-worklet.js`, processors `pcm-capture` and `pcm-player`.
- Produces: voice/video UI with calling/ringing/connected/error states, mic/camera controls, timer and hang-up.

- [ ] Implement `MediaCallRelay` with `getUserMedia`, 16 kHz `AudioContext`, worklet loading, capture/playback nodes, JPEG canvas video, `binaryType='arraybuffer'`, role-aware signaling, frame logging counters, mute, camera toggle, timer, ring timeout and complete cleanup.
- [ ] Lazy-load `MediaCallRelay` in `App.jsx` and render it for every active call; leave `WebRTCCall` unused as legacy code.
- [ ] Run `npm run build` and `npm run lint`; fix only errors introduced by this change and report pre-existing warnings separately.

### Task 4: Deployment and end-to-end verification

**Files:**
- No additional production files unless verification exposes a defect.

- [ ] Run backend tests/checks, restart Daphne with the existing service script, and confirm the process remains healthy.
- [ ] Build frontend and verify `/pcm-worklet.js` returns JavaScript with the expected MIME type.
- [ ] Log in as both test accounts, open two authenticated media WebSockets, exchange `audio_start` and a known binary frame, and verify only the target receives the exact bytes.
- [ ] Run browser voice and video calls with fake media devices; verify permission capture, worklet loading, `connected` state, non-zero sent/received audio counters, non-zero sent/received video counters for video, controls and hang-up cleanup.
- [ ] Recheck chat rendering and message WebSocket realtime events; report any remaining pre-existing failures.

export const MEDIA_TYPE_AUDIO = 1;
export const MEDIA_TYPE_VIDEO = 2;
export const MAX_MEDIA_PACKET_BYTES = 262144;

export function createMediaPacket(type, payload) {
  if (type !== MEDIA_TYPE_AUDIO && type !== MEDIA_TYPE_VIDEO) {
    throw new Error('Unknown media type');
  }
  const bytes = payload instanceof Uint8Array
    ? payload
    : new Uint8Array(payload instanceof ArrayBuffer ? payload : 0);
  if (bytes.byteLength + 1 > MAX_MEDIA_PACKET_BYTES) {
    throw new Error('Media packet too large');
  }
  const packet = new Uint8Array(bytes.byteLength + 1);
  packet[0] = type;
  packet.set(bytes, 1);
  return packet;
}

export function readMediaPacket(data) {
  const bytes = data instanceof Uint8Array
    ? data
    : new Uint8Array(data instanceof ArrayBuffer ? data : 0);
  if (bytes.byteLength < 2) throw new Error('Invalid media packet');
  const type = bytes[0];
  if (type !== MEDIA_TYPE_AUDIO && type !== MEDIA_TYPE_VIDEO) {
    throw new Error('Unknown media type');
  }
  return { type, payload: bytes.subarray(1) };
}

export function getVideoProfile(isMobile) {
  return isMobile
    ? { width: 320, height: 240, fps: 8, quality: 0.5 }
    : { width: 480, height: 360, fps: 12, quality: 0.55 };
}

export function formatCallTime(value) {
  const total = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

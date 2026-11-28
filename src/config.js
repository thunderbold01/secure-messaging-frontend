const host = window.location.hostname;
const port = window.location.port;
const wsProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws';

export const API_BASE = '/api';

export const WS_BASE = `${wsProtocol}://${host}${port ? ':' + port : ''}/ws/call/`;

console.log('[Config] Protocol:', window.location.protocol, '| API:', API_BASE, '| WS:', WS_BASE);

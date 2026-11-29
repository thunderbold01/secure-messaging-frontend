import axios from 'axios';
import { API_BASE } from '../config';
import { sanitizeObject, sanitizeString } from '../utils/sanitize.js';

const api = axios.create({
    baseURL: API_BASE,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
    timeout: 30000,
    withCredentials: false,
});

function isTokenValid(token) {
    if (!token || typeof token !== 'string') return false;
    if (token.length < 10 || token.length > 200) return false;
    if (!/^[a-f0-9]+$/.test(token)) return false;
    return true;
}

function isUserValid(user) {
    if (!user || typeof user !== 'object') return false;
    if (!user.username || typeof user.username !== 'string') return false;
    if (user.username.length < 3 || user.username.length > 30) return false;
    return true;
}

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token && isTokenValid(token)) {
            config.headers.Authorization = `Token ${token}`;
        }

        if (config.data && typeof config.data === 'object' && !(config.data instanceof FormData)) {
            config.data = sanitizeObject(config.data);
        }

        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        if (error.code === 'ECONNABORTED' || !error.response) {
            window.dispatchEvent(new CustomEvent('api-offline', {
                detail: { message: 'Servidor offline. Tentando reconectar...' }
            }));
        }

        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.replace('/login.html');
        }

        if (error.response?.status === 403) {
            console.warn('[API] Acesso negado');
        }

        if (error.response?.status === 429) {
            console.warn('[API] Rate limit excedido');
        }

        return Promise.reject(error);
    }
);

export const authService = {
    register: (userData) => api.post('/registro/', userData),
    login: (credentials) => api.post('/login/', credentials),
    logout: () => api.post('/logout/'),
    getProfile: () => api.get('/perfil/'),
};

export const userService = {
    searchByPhone: (phone) => {
        const cleanPhone = phone.replace(/\D/g, '');
        if (cleanPhone.length < 9 || cleanPhone.length > 15) {
            return Promise.reject(new Error('Telefone invalido'));
        }
        return api.get('/buscar/', { params: { telefone: cleanPhone } });
    },
    getFriendRequests: () => api.get('/solicitacoes/'),
    sendFriendRequest: (phone, message) => {
        const cleanPhone = phone.replace(/\D/g, '');
        return api.post('/solicitacoes/enviar/', {
            telefone: cleanPhone,
            mensagem: sanitizeString(message || 'Ola! Gostaria de adicionar voce.')
        });
    },
    respondToRequest: (requestId, action) => {
        if (!requestId || !['ACEITAR', 'RECUSAR'].includes(action)) {
            return Promise.reject(new Error('Parametros invalidos'));
        }
        return api.post(`/solicitacoes/${requestId}/responder/`, { acao: action });
    },
    getFriends: () => api.get('/amigos/'),
};

export const chatService = {
    getConversations: () => api.get('/conversas/'),
    getMessages: (conversationId, includeMedia = false) => {
        if (!conversationId) return Promise.reject(new Error('ID da conversa invalido'));
        return api.get(`/conversas/${conversationId}/mensagens/`, {
            params: { include_media: includeMedia ? '1' : '0' },
        });
    },
    sendMessage: (conversationId, content) => {
        if (!conversationId) return Promise.reject(new Error('ID da conversa invalido'));
        if (!content || content.length > 5000) {
            return Promise.reject(new Error('Mensagem invalida'));
        }
        return api.post(`/conversas/${conversationId}/enviar/`, {
            conteudo: content,
            tipo: 'TEXTO'
        });
    },
    sendFile: (conversationId, arquivoBase64, tipo, nomeArquivo, mimeType, isRecording = false) => {
        if (!conversationId) return Promise.reject(new Error('ID da conversa invalido'));
        if (!['IMAGEM', 'VIDEO', 'AUDIO', 'ARQUIVO'].includes(tipo)) {
            return Promise.reject(new Error('Tipo de arquivo invalido'));
        }
        const allowedMimes = {
            'IMAGEM': ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
            'VIDEO': ['video/mp4', 'video/webm', 'video/ogg'],
            'AUDIO': ['audio/webm', 'audio/ogg', 'audio/mpeg', 'audio/wav'],
            'ARQUIVO': ['application/pdf', 'text/plain', 'application/zip',
                       'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
        };
        if (mimeType && allowedMimes[tipo] && !allowedMimes[tipo].includes(mimeType)) {
            return Promise.reject(new Error('Tipo de MIME nao permitido'));
        }
        return api.post(`/conversas/${conversationId}/enviar-arquivo/`, {
            arquivo_base64: arquivoBase64,
            tipo: tipo,
            nome_arquivo: sanitizeString(nomeArquivo),
            mime_type: mimeType || 'application/octet-stream',
            is_recording: isRecording,
        });
    },
    getFileData: async (mensagemId) => {
        if (!mensagemId) throw new Error('ID da mensagem invalido');
        const response = await api.get(`/mensagens/${mensagemId}/baixar-arquivo/`);
        return response.data;
    },
    downloadFile: async (mensagemId, fallbackName = 'arquivo') => {
        const data = await chatService.getFileData(mensagemId);
        if (!data?.arquivo_base64) throw new Error('Ficheiro indisponivel');

        const dataUrl = data.arquivo_base64;
        const commaIndex = dataUrl.indexOf(',');
        const header = commaIndex >= 0 ? dataUrl.slice(0, commaIndex) : '';
        const base64Data = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
        const mimeType = header.match(/^data:([^;]+)/)?.[1] || 'application/octet-stream';
        if (window.chataaeeNative?.download) {
            await window.chataaeeNative.download({
                arquivo_base64: dataUrl,
                nome: data.nome || fallbackName || 'arquivo',
                mime_type: mimeType,
            });
            return data;
        }
        const binary = atob(base64Data);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
        const blob = new Blob([bytes], { type: mimeType });
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = data.nome || fallbackName || 'arquivo';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
        return data;
    },
};

export const cryptoService = {
    testCrypto: () => api.get('/crypto/demo/'),
    gerarChavesRSA: () => api.post('/crypto/gerar-chaves/'),
    obterChavePublica: (usuarioId) => {
        if (!usuarioId || isNaN(usuarioId)) {
            return Promise.reject(new Error('ID do usuario invalido'));
        }
        return api.get(`/crypto/chave-publica/${parseInt(usuarioId)}/`);
    },
    verificarChaves: () => api.get('/crypto/verificar-chaves/'),
    revogarChaves: () => api.post('/crypto/revogar-chaves/'),
    infoCriptografia: () => api.get('/info/criptografia/'),
};

export const adminService = {
    getStats: () => api.get('/admin/stats/'),
    getUsuarios: () => api.get('/admin/usuarios/'),
    getMensagens: () => api.get('/admin/mensagens/'),
    getChaves: () => api.get('/admin/chaves/'),
    getLogs: () => api.get('/admin/logs/'),
    getEstatisticas: () => api.get('/admin/estatisticas/'),
    forcarLogout: (userId) => {
        if (!userId || isNaN(userId)) {
            return Promise.reject(new Error('ID do usuario invalido'));
        }
        return api.post(`/admin/forcar-logout/${parseInt(userId)}/`);
    },
};

export const contactService = {
    sync: (contacts) => api.post('/contatos/sincronizar/', { contatos: contacts }),
};

export const ecosystemService = {
    search: (query) => api.get('/ecosystem/search/', { params: { q: query } }),
    servers: () => api.get('/ecosystem/servers/'),
    createServer: (data) => api.post('/ecosystem/servers/', data),
    serverDetail: (id) => api.get(`/ecosystem/servers/${id}/`),
    addServerMember: (id, userId) => api.post(`/ecosystem/servers/${id}/members/`, { user_id: userId }),
    removeServerMember: (id, userId) => api.delete(`/ecosystem/servers/${id}/members/${userId}/`),
    updateServerMemberRole: (id, userId, role, extra = {}) => api.patch(`/ecosystem/servers/${id}/members/${userId}/`, { role, ...extra }),
    leaveServer: (id) => api.post(`/ecosystem/servers/${id}/leave/`, {}),
    joinServer: (id) => api.post(`/ecosystem/servers/${id}/join/`, {}),
    joinServerInvite: (code) => api.post(`/ecosystem/servers/join/${code}/`, {}),
    updateServerSettings: (id, data) => api.patch(`/ecosystem/servers/${id}/settings/`, data),
    createServerCategory: (id, data) => api.post(`/ecosystem/servers/${id}/categories/`, data),
    updateServerCategory: (id, categoryId, data) => api.patch(`/ecosystem/servers/${id}/categories/${categoryId}/`, data),
    deleteServerCategory: (id, categoryId) => api.delete(`/ecosystem/servers/${id}/categories/${categoryId}/`),
    createServerRole: (id, data) => api.post(`/ecosystem/servers/${id}/roles/`, data),
    updateServerRole: (id, roleId, data) => api.patch(`/ecosystem/servers/${id}/roles/${roleId}/`, data),
    deleteServerRole: (id, roleId) => api.delete(`/ecosystem/servers/${id}/roles/${roleId}/`),
    createServerInvite: (id, data = {}) => api.post(`/ecosystem/servers/${id}/invites/`, data),
    revokeServerInvite: (id, code) => api.delete(`/ecosystem/servers/${id}/invites/${code}/`),
    serverJoinRequests: (id) => api.get(`/ecosystem/servers/${id}/join-requests/`),
    approveServerJoinRequest: (id, requestId, action = 'approve') => api.post(`/ecosystem/servers/${id}/join-requests/${requestId}/approve/`, { action }),
    banServerMember: (id, userId, reason) => api.post(`/ecosystem/servers/${id}/moderation/bans/`, { user_id: userId, reason }),
    unbanServerMember: (id, userId) => api.delete(`/ecosystem/servers/${id}/moderation/bans/${userId}/`),
    muteServerMember: (id, userId, until, reason) => api.post(`/ecosystem/servers/${id}/moderation/mutes/`, { user_id: userId, until, reason }),
    unmuteServerMember: (id, userId) => api.delete(`/ecosystem/servers/${id}/moderation/mutes/${userId}/`),
    serverAudit: (id) => api.get(`/ecosystem/servers/${id}/audit/`),
    channels: (serverId) => api.get(`/ecosystem/servers/${serverId}/channels/`),
    createChannel: (serverId, data) => api.post(`/ecosystem/servers/${serverId}/channels/`, data),
    updateChannel: (channelId, data) => api.patch(`/ecosystem/channels/${channelId}/`, data),
    deleteChannel: (channelId) => api.delete(`/ecosystem/channels/${channelId}/`),
    channelAccess: (channelId, data) => api.post(`/ecosystem/channels/${channelId}/access/`, data),
    removeChannelAccess: (channelId, userId) => api.delete(`/ecosystem/channels/${channelId}/access/`, { data: { user_id: userId } }),
    channelPermission: (channelId, data) => api.post(`/ecosystem/channels/${channelId}/permissions/`, data),
    channelMessages: (channelId) => api.get(`/ecosystem/channels/${channelId}/messages/`),
    channelParticipants: (channelId) => api.get(`/ecosystem/channels/${channelId}/participants/`),
    sendChannelMessage: (channelId, content, extra = {}) => api.post(`/ecosystem/channels/${channelId}/messages/`, { content, ...extra }),
    updateChannelMessage: (channelId, messageId, data) => api.patch(`/ecosystem/channels/${channelId}/messages/${messageId}/`, data),
    deleteChannelMessage: (channelId, messageId) => api.delete(`/ecosystem/channels/${channelId}/messages/${messageId}/`),
    reactChannelMessage: (channelId, messageId, emoji) => api.post(`/ecosystem/channels/${channelId}/messages/${messageId}/react/`, { emoji }),
    channelForum: (channelId) => api.get(`/ecosystem/channels/${channelId}/forum/`),
    createChannelThread: (channelId, data) => api.post(`/ecosystem/channels/${channelId}/forum/`, data),
    groups: () => api.get('/ecosystem/groups/'),
    createGroup: (data) => api.post('/ecosystem/groups/', data),
    groupDetail: (groupId) => api.get(`/ecosystem/groups/${groupId}/`),
    addGroupMember: (groupId, userId) => api.post(`/ecosystem/groups/${groupId}/members/`, { user_id: userId }),
    removeGroupMember: (groupId, userId) => api.delete(`/ecosystem/groups/${groupId}/members/${userId}/`),
    promoteGroupAdmin: (groupId, userId) => api.post(`/ecosystem/groups/${groupId}/admins/${userId}/`),
    demoteGroupAdmin: (groupId, userId) => api.delete(`/ecosystem/groups/${groupId}/admins/${userId}/`),
    leaveGroup: (groupId) => api.post(`/ecosystem/groups/${groupId}/leave/`, {}),
    groupMessages: (groupId) => api.get(`/ecosystem/groups/${groupId}/messages/`),
    sendGroupMessage: (groupId, content) => api.post(`/ecosystem/groups/${groupId}/messages/`, { content }),
    sendGroupAudio: (groupId, fileBase64, name, type) => api.post(`/ecosystem/groups/${groupId}/messages/`, { media_base64: fileBase64, media_name: name, media_type: type }),
    updateGroupSettings: (groupId, data) => api.patch(`/ecosystem/groups/${groupId}/settings/`, data),
    updateGroupMemberRole: (groupId, userId, role, extra = {}) => api.patch(`/ecosystem/groups/${groupId}/members/${userId}/`, { role, ...extra }),
    createGroupRole: (groupId, data) => api.post(`/ecosystem/groups/${groupId}/roles/`, data),
    updateGroupRole: (groupId, roleId, data) => api.patch(`/ecosystem/groups/${groupId}/roles/${roleId}/`, data),
    deleteGroupRole: (groupId, roleId) => api.delete(`/ecosystem/groups/${groupId}/roles/${roleId}/`),
    updateGroupPermission: (groupId, userId, permissions) => api.post(`/ecosystem/groups/${groupId}/permissions/${userId}/`, { permissions }),
    createGroupInvite: (groupId, data = {}) => api.post(`/ecosystem/groups/${groupId}/invites/`, data),
    revokeGroupInvite: (groupId, code) => api.delete(`/ecosystem/groups/${groupId}/invites/${code}/`),
    joinGroupInvite: (code) => api.post(`/ecosystem/groups/join/${code}/`, {}),
    groupJoinRequests: (groupId) => api.get(`/ecosystem/groups/${groupId}/join-requests/`),
    approveGroupJoinRequest: (groupId, requestId, action = 'approve') => api.post(`/ecosystem/groups/${groupId}/join-requests/${requestId}/approve/`, { action }),
    updateGroupMessage: (groupId, messageId, data) => api.patch(`/ecosystem/groups/${groupId}/messages/${messageId}/`, data),
    deleteGroupMessage: (groupId, messageId) => api.delete(`/ecosystem/groups/${groupId}/messages/${messageId}/`),
    reactGroupMessage: (groupId, messageId, emoji) => api.post(`/ecosystem/groups/${groupId}/messages/${messageId}/react/`, { emoji }),
    groupPins: (groupId) => api.get(`/ecosystem/groups/${groupId}/pins/`),
    groupPolls: (groupId) => api.get(`/ecosystem/groups/${groupId}/polls/`),
    createGroupPoll: (groupId, data) => api.post(`/ecosystem/groups/${groupId}/polls/`, data),
    voteGroupPoll: (groupId, pollId, optionIndex) => api.post(`/ecosystem/groups/${groupId}/polls/${pollId}/vote/`, { option_index: optionIndex }),
    closeGroupPoll: (groupId, pollId, closed = true) => api.patch(`/ecosystem/groups/${groupId}/polls/${pollId}/`, { closed }),
    groupEvents: (groupId) => api.get(`/ecosystem/groups/${groupId}/events/`),
    createGroupEvent: (groupId, data) => api.post(`/ecosystem/groups/${groupId}/events/`, data),
    registerGroupEvent: (groupId, eventId) => api.post(`/ecosystem/groups/${groupId}/events/${eventId}/register/`, {}),
    groupDocuments: (groupId) => api.get(`/ecosystem/groups/${groupId}/documents/`),
    uploadGroupDocument: (groupId, data) => api.post(`/ecosystem/groups/${groupId}/documents/`, data),
    downloadGroupDocument: (groupId, documentId) => api.get(`/ecosystem/groups/${groupId}/documents/${documentId}/download/`),
    groupCalls: (groupId) => api.get(`/ecosystem/groups/${groupId}/calls/`),
    startGroupCall: (groupId, kind) => api.post(`/ecosystem/groups/${groupId}/calls/`, { kind }),
    endGroupCall: (groupId, callId) => api.patch(`/ecosystem/groups/${groupId}/calls/${callId}/`, { ended: true }),
    groupModeration: (groupId) => api.get(`/ecosystem/groups/${groupId}/moderation/`),
    muteGroupMember: (groupId, userId, minutes, reason) => api.post(`/ecosystem/groups/${groupId}/moderation/mute/`, { user_id: userId, minutes, reason }),
    banGroupMember: (groupId, userId, reason) => api.post(`/ecosystem/groups/${groupId}/moderation/ban/`, { user_id: userId, reason }),
    unbanGroupMember: (groupId, userId) => api.delete(`/ecosystem/groups/${groupId}/moderation/bans/${userId}/`),
    posts: () => api.get('/ecosystem/social/posts/'),
    createPost: (data) => api.post('/ecosystem/social/posts/', data),
    react: (postId, emoji) => api.post(`/ecosystem/posts/${postId}/react/`, { emoji }),
    comment: (postId, content) => api.post(`/ecosystem/posts/${postId}/comments/`, { content }),
    events: () => api.get('/ecosystem/events/'),
    createEvent: (data) => api.post('/ecosystem/events/', data),
    registerEvent: (eventId) => api.post(`/ecosystem/events/${eventId}/register/`, {}),
    organizations: () => api.get('/ecosystem/organizations/'),
    createOrganization: (data) => api.post('/ecosystem/organizations/', data),
    projects: (organizationId) => api.get(`/ecosystem/organizations/${organizationId}/projects/`),
    createProject: (organizationId, data) => api.post(`/ecosystem/organizations/${organizationId}/projects/`, data),
    tasks: (projectId) => api.get(`/ecosystem/projects/${projectId}/tasks/`),
    createTask: (projectId, data) => api.post(`/ecosystem/projects/${projectId}/tasks/`, data),
    updateTask: (taskId, data) => api.patch(`/ecosystem/tasks/${taskId}/`, data),
    documents: () => api.get('/ecosystem/documents/'),
    uploadDocument: (data) => api.post('/ecosystem/documents/', data),
    downloadDocument: (documentId) => api.get(`/ecosystem/documents/${documentId}/download/`),
    threads: (serverId) => api.get(`/ecosystem/servers/${serverId}/forum/`),
    createThread: (serverId, data) => api.post(`/ecosystem/servers/${serverId}/forum/`, data),
    postsForum: (threadId) => api.get(`/ecosystem/forum/${threadId}/posts/`),
    createForumPost: (threadId, content) => api.post(`/ecosystem/forum/${threadId}/posts/`, { content }),
};

export default api;

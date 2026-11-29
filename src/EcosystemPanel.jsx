import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const C = {
  bg: 'rgba(244,244,245,.9)',
  panel: 'rgba(255,255,255,.82)',
  text: '#08090b',
  muted: 'rgba(8,9,11,.5)',
  line: 'rgba(8,9,11,.1)',
  black: '#08090b',
  white: '#ffffff',
  danger: '#ed4245',
};

function Icon({ name, size = 18 }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' };
  if (name === 'users') return <svg {...p}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/></svg>;
  if (name === 'chat') return <svg {...p}><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/></svg>;
  if (name === 'heart') return <svg {...p}><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"/></svg>;
  if (name === 'calendar') return <svg {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
  if (name === 'building') return <svg {...p}><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M8 10h.01M16 10h.01M8 14h.01M16 14h.01"/></svg>;
  if (name === 'file') return <svg {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>;
  if (name === 'forum') return <svg {...p}><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/><path d="M8 9h8M8 13h5"/></svg>;
  if (name === 'plus') return <svg {...p}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
  if (name === 'close') return <svg {...p}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
  return <svg {...p}><circle cx="12" cy="12" r="9"/></svg>;
}

const TABS = [
  ['communities', 'Comunidades', 'users'],
  ['groups', 'Grupos', 'chat'],
  ['social', 'Social', 'heart'],
  ['events', 'Eventos', 'calendar'],
  ['organizations', 'Empresas', 'building'],
  ['documents', 'Documentos', 'file'],
  ['forums', 'Fóruns', 'forum'],
];

function Field({ label, children }) {
  return <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11, color: C.muted }}>{label}{children}</label>;
}

function Input(props) {
  return <input {...props} style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: `1px solid ${C.line}`, background: C.white, color: C.text, font: 'inherit', fontSize: 13, outline: 'none', ...props.style }} />;
}

function TextArea(props) {
  return <textarea {...props} style={{ width: '100%', minHeight: 76, resize: 'vertical', padding: '10px 12px', borderRadius: 10, border: `1px solid ${C.line}`, background: C.white, color: C.text, font: 'inherit', fontSize: 13, outline: 'none', ...props.style }} />;
}

function Button({ children, onClick, kind = 'primary', style, disabled, type = 'button', ...rest }) {
  const colors = kind === 'danger' ? { bg: C.danger, fg: '#fff' } : kind === 'ghost' ? { bg: 'transparent', fg: C.muted } : { bg: C.black, fg: '#fff' };
  return <button {...rest} type={type} onClick={onClick} disabled={disabled} style={{ padding: '9px 14px', borderRadius: 10, border: kind === 'ghost' ? `1px solid ${C.line}` : 'none', background: colors.bg, color: colors.fg, font: 'inherit', fontSize: 12, fontWeight: 650, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1, ...style }}>{children}</button>;
}

function Card({ children, style }) {
  return <div style={{ padding: 16, borderRadius: 16, background: C.panel, border: `1px solid ${C.line}`, boxShadow: 'inset 0 1px rgba(255,255,255,.9), 0 12px 30px rgba(8,9,11,.06)', ...style }}>{children}</div>;
}

function Empty({ children }) {
  return <div style={{ padding: 28, textAlign: 'center', color: C.muted, fontSize: 13, lineHeight: 1.6 }}>{children}</div>;
}

function ListRow({ active, onClick, children, actions }) {
  return <div onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 12px', borderRadius: 12, border: `1px solid ${active ? 'rgba(8,9,11,.25)' : 'transparent'}`, background: active ? 'rgba(8,9,11,.06)' : 'transparent', cursor: onClick ? 'pointer' : 'default' }}><div style={{ flex: 1, minWidth: 0 }}>{children}</div>{actions}</div>;
}

export default function EcosystemPanel({ user, service, onClose }) {
  const [tab, setTab] = useState('communities');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [servers, setServers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [posts, setPosts] = useState([]);
  const [events, setEvents] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [selectedServer, setSelectedServer] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [selectedOrganization, setSelectedOrganization] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [channels, setChannels] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [threads, setThreads] = useState([]);
  const [selectedThread, setSelectedThread] = useState(null);
  const [forumPosts, setForumPosts] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [postText, setPostText] = useState('');
  const [forumText, setForumText] = useState('');
  const [serverForm, setServerForm] = useState({ name: '', description: '', is_public: true });
  const [channelForm, setChannelForm] = useState({ name: '', kind: 'text' });
  const [groupForm, setGroupForm] = useState({ name: '', description: '', participants: '' });
  const [eventForm, setEventForm] = useState({ title: '', description: '', starts_at: '', ends_at: '', capacity: 0, is_public: true });
  const [orgForm, setOrgForm] = useState({ name: '', description: '' });
  const [projectForm, setProjectForm] = useState({ name: '', description: '' });
  const [taskForm, setTaskForm] = useState({ title: '', priority: 'medium' });
  const [threadForm, setThreadForm] = useState({ title: '', content: '' });
  const fileRef = useRef(null);

  const run = useCallback(async (fn, success) => {
    setLoading(true);
    setError('');
    try {
      const response = await fn();
      if (success) success(response.data);
      return response.data;
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Erro de ligacao');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadServers = useCallback(() => run(() => service.servers(), data => setServers(data.servers || [])), [run]);
  const loadGroups = useCallback(() => run(() => service.groups(), data => setGroups(data.groups || [])), [run]);
  const loadPosts = useCallback(() => run(() => service.posts(), data => setPosts(data.posts || [])), [run]);
  const loadEvents = useCallback(() => run(() => service.events(), data => setEvents(data.events || [])), [run]);
  const loadOrganizations = useCallback(() => run(() => service.organizations(), data => setOrganizations(data.organizations || [])), [run]);
  const loadDocuments = useCallback(() => run(() => service.documents(), data => setDocuments(data.documents || [])), [run]);
  const loadChannels = useCallback((serverId) => run(() => service.channels(serverId), data => setChannels(data.channels || [])), [run]);
  const loadMessages = useCallback((channelId) => run(() => service.channelMessages(channelId), data => setMessages(data.messages || [])), [run]);
  const loadProjects = useCallback((orgId) => run(() => service.projects(orgId), data => setProjects(data.projects || [])), [run]);
  const loadTasks = useCallback((projectId) => run(() => service.tasks(projectId), data => setTasks(data.tasks || [])), [run]);
  const loadThreads = useCallback((serverId) => run(() => service.threads(serverId), data => setThreads(data.threads || [])), [run]);
  const loadForumPosts = useCallback((threadId) => run(() => service.postsForum(threadId), data => setForumPosts(data.posts || [])), [run]);

  useEffect(() => {
    if (tab === 'communities') loadServers();
    if (tab === 'groups') loadGroups();
    if (tab === 'social') loadPosts();
    if (tab === 'events') loadEvents();
    if (tab === 'organizations') loadOrganizations();
    if (tab === 'documents') loadDocuments();
    if (tab === 'forums' && selectedServer) loadThreads(selectedServer.id);
  }, [tab, selectedServer, loadServers, loadGroups, loadPosts, loadEvents, loadOrganizations, loadDocuments, loadThreads]);

  const selectServer = async (server) => {
    setSelectedServer(server);
    setSelectedChannel(null);
    setMessages([]);
    await loadChannels(server.id);
  };

  const joinServer = async (server, event) => {
    event?.stopPropagation();
    const result = await run(() => service.joinServer(server.id));
    if (!result) return;
    await loadServers();
    if (selectedServer?.id === server.id) await loadChannels(server.id);
  };

  const selectChannel = async (channel) => {
    setSelectedChannel(channel);
    await loadMessages(channel.id);
  };

  const selectGroup = async (group) => {
    setSelectedGroup(group);
    await run(() => service.groupMessages(group.id), data => setMessages(data.messages || []));
  };

  const sendMessage = async () => {
    const content = messageText.trim();
    if (!content) return;
    if (selectedChannel) {
      const result = await run(() => service.sendChannelMessage(selectedChannel.id, content));
      if (result) { setMessageText(''); await loadMessages(selectedChannel.id); }
    } else if (selectedGroup) {
      const result = await run(() => service.sendGroupMessage(selectedGroup.id, content));
      if (result) { setMessageText(''); await run(() => service.groupMessages(selectedGroup.id), data => setMessages(data.messages || [])); }
    }
  };

  const createServer = async (event) => {
    event.preventDefault();
    const result = await run(() => service.createServer(serverForm));
    if (result) { setServerForm({ name: '', description: '', is_public: true }); await loadServers(); }
  };

  const createChannel = async (event) => {
    event.preventDefault();
    if (!selectedServer) return;
    const result = await run(() => service.createChannel(selectedServer.id, channelForm));
    if (result) { setChannelForm({ name: '', kind: 'text' }); await loadChannels(selectedServer.id); }
  };

  const createGroup = async (event) => {
    event.preventDefault();
    const participants = groupForm.participants.split(',').map(value => Number(value.trim())).filter(Boolean);
    const result = await run(() => service.createGroup({ ...groupForm, participants }));
    if (result) { setGroupForm({ name: '', description: '', participants: '' }); await loadGroups(); }
  };

  const publishPost = async () => {
    if (!postText.trim()) return;
    const result = await run(() => service.createPost({ content: postText.trim() }));
    if (result) { setPostText(''); await loadPosts(); }
  };

  const createEvent = async (event) => {
    event.preventDefault();
    const payload = {
      ...eventForm,
      starts_at: new Date(eventForm.starts_at).toISOString(),
      ends_at: new Date(eventForm.ends_at).toISOString(),
    };
    const result = await run(() => service.createEvent(payload));
    if (result) { setEventForm({ title: '', description: '', starts_at: '', ends_at: '', capacity: 0, is_public: true }); await loadEvents(); }
  };

  const createOrganization = async (event) => {
    event.preventDefault();
    const result = await run(() => service.createOrganization(orgForm));
    if (result) { setOrgForm({ name: '', description: '' }); await loadOrganizations(); }
  };

  const selectOrganization = async (organization) => {
    setSelectedOrganization(organization);
    setSelectedProject(null);
    setTasks([]);
    await loadProjects(organization.id);
  };

  const createProject = async (event) => {
    event.preventDefault();
    if (!selectedOrganization) return;
    const result = await run(() => service.createProject(selectedOrganization.id, projectForm));
    if (result) { setProjectForm({ name: '', description: '' }); await loadProjects(selectedOrganization.id); }
  };

  const selectProject = async (project) => {
    setSelectedProject(project);
    await loadTasks(project.id);
  };

  const createTask = async (event) => {
    event.preventDefault();
    if (!selectedProject) return;
    const result = await run(() => service.createTask(selectedProject.id, taskForm));
    if (result) { setTaskForm({ title: '', priority: 'medium' }); await loadTasks(selectedProject.id); }
  };

  const toggleTask = async (task) => {
    const status = task.status === 'done' ? 'todo' : 'done';
    const result = await run(() => service.updateTask(task.id, { status }));
    if (result && selectedProject) await loadTasks(selectedProject.id);
  };

  const uploadDocument = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setError('Ficheiro muito grande (maximo 10 MB)'); return; }
    const reader = new FileReader();
    reader.onload = async () => {
      const encoded = String(reader.result).split(',')[1] || '';
      const result = await run(() => service.uploadDocument({ name: file.name, mime_type: file.type || 'application/octet-stream', file_base64: encoded }));
      if (result) await loadDocuments();
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const downloadDocument = async (document) => {
    const data = await run(() => service.downloadDocument(document.id));
    if (!data) return;
    const link = window.document.createElement('a');
    link.href = `data:${data.mime_type};base64,${data.file_base64}`;
    link.download = data.name;
    window.document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const createThread = async (event) => {
    event.preventDefault();
    if (!selectedServer) return;
    const result = await run(() => service.createThread(selectedServer.id, threadForm));
    if (result) { setThreadForm({ title: '', content: '' }); await loadThreads(selectedServer.id); }
  };

  const selectThread = async (thread) => {
    setSelectedThread(thread);
    await loadForumPosts(thread.id);
  };

  const replyForum = async () => {
    if (!forumText.trim() || !selectedThread) return;
    const result = await run(() => service.createForumPost(selectedThread.id, forumText.trim()));
    if (result) { setForumText(''); await loadForumPosts(selectedThread.id); }
  };

  const content = useMemo(() => {
    if (tab === 'communities') {
      return (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, .8fr) minmax(280px, 1.2fr)', gap: 16, height: '100%' }}>
          <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Card><form onSubmit={createServer} style={{ display: 'grid', gap: 10 }}><strong>Criar servidor</strong><Input placeholder="Nome" value={serverForm.name} onChange={e => setServerForm({ ...serverForm, name: e.target.value })} required /><TextArea placeholder="Descricao" value={serverForm.description} onChange={e => setServerForm({ ...serverForm, description: e.target.value })} /><label style={{ fontSize: 12 }}><input type="checkbox" checked={serverForm.is_public} onChange={e => setServerForm({ ...serverForm, is_public: e.target.checked })}/> Servidor publico</label><Button type="submit">Criar</Button></form></Card>
            {servers.map(server => <ListRow key={server.id} active={selectedServer?.id === server.id} onClick={() => selectServer(server)} actions={server.owner.id !== user?.id ? (server.is_public ? <Button onClick={(event) => joinServer(server, event)}>Entrar</Button> : <span style={{ fontSize: 10, color: C.muted }}>Membro</span>) : null}><strong>{server.name}</strong><div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>{server.member_count} membros · {server.is_public ? 'publico' : 'privado'}</div></ListRow>)}
            {!servers.length && <Empty>Nenhum servidor ainda.</Empty>}
          </div>
          <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {selectedServer ? <>
              <Card><div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}><div><strong>{selectedServer.name}</strong><div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>{selectedServer.description}</div></div><Button kind="ghost" onClick={() => { setTab('forums'); loadThreads(selectedServer.id); }}>Forum</Button></div><form onSubmit={createChannel} style={{ display: 'flex', gap: 8, marginTop: 12 }}><Input placeholder="Novo canal" value={channelForm.name} onChange={e => setChannelForm({ ...channelForm, name: e.target.value })} required /><select value={channelForm.kind} onChange={e => setChannelForm({ ...channelForm, kind: e.target.value })} style={{ borderRadius: 10, border: `1px solid ${C.line}`, background: '#fff', padding: '0 8px' }}><option value="text">Texto</option><option value="voice">Voz</option><option value="video">Video</option><option value="announcement">Anuncios</option></select><Button type="submit">Criar</Button></form></Card>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{channels.map(channel => <Button key={channel.id} kind="ghost" style={{ background: selectedChannel?.id === channel.id ? '#08090b' : 'transparent', color: selectedChannel?.id === channel.id ? '#fff' : C.text }} onClick={() => selectChannel(channel)}># {channel.name}</Button>)}</div>
              {selectedChannel ? <Card style={{ flex: 1, minHeight: 260, display: 'flex', flexDirection: 'column' }}><strong># {selectedChannel.name}</strong><div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, margin: '12px 0' }}>{messages.map(message => <div key={message.id}><b style={{ fontSize: 12 }}>{message.sender.username}</b><div style={{ fontSize: 13, marginTop: 2 }}>{message.content}</div></div>)}</div><div style={{ display: 'flex', gap: 8 }}><Input placeholder="Mensagem..." value={messageText} onChange={e => setMessageText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') sendMessage(); }} /><Button onClick={sendMessage}>Enviar</Button></div></Card> : <Empty>Escolha um canal.</Empty>}
            </> : <Empty>Escolha ou crie um servidor.</Empty>}
          </div>
        </div>
      );
    }

    if (tab === 'groups') {
      return <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, .8fr) minmax(280px, 1.2fr)', gap: 16, height: '100%' }}>
        <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}><Card><form onSubmit={createGroup} style={{ display: 'grid', gap: 10 }}><strong>Criar grupo</strong><Input placeholder="Nome" value={groupForm.name} onChange={e => setGroupForm({ ...groupForm, name: e.target.value })} required/><TextArea placeholder="Descricao" value={groupForm.description} onChange={e => setGroupForm({ ...groupForm, description: e.target.value })}/><Input placeholder="IDs dos participantes separados por virgula" value={groupForm.participants} onChange={e => setGroupForm({ ...groupForm, participants: e.target.value })}/><Button type="submit">Criar</Button></form></Card>{groups.map(group => <ListRow key={group.id} active={selectedGroup?.id === group.id} onClick={() => selectGroup(group)}><strong>{group.name}</strong><div style={{ fontSize: 11, color: C.muted }}>{group.participant_count} participantes</div></ListRow>)}</div>
        <Card style={{ display: 'flex', flexDirection: 'column', minHeight: 300 }}><strong>{selectedGroup?.name || 'Mensagens de grupo'}</strong><div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, margin: '12px 0' }}>{messages.map(message => <div key={message.id}><b style={{ fontSize: 12 }}>{message.sender.username}</b><div style={{ fontSize: 13 }}>{message.content}</div></div>)}</div>{selectedGroup && <div style={{ display: 'flex', gap: 8 }}><Input placeholder="Mensagem..." value={messageText} onChange={e => setMessageText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') sendMessage(); }}/><Button onClick={sendMessage}>Enviar</Button></div>}</Card>
      </div>;
    }

    if (tab === 'social') {
      return <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}><Card><TextArea placeholder="O que queres partilhar?" value={postText} onChange={e => setPostText(e.target.value)}/><div style={{ textAlign: 'right', marginTop: 8 }}><Button onClick={publishPost}>Publicar</Button></div></Card>{posts.map(post => <Card key={post.id}><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><b>{post.author.username}</b><span style={{ fontSize: 11, color: C.muted }}>{new Date(post.created_at).toLocaleString('pt-PT')}</span></div><p style={{ margin: '12px 0', lineHeight: 1.6, fontSize: 14 }}>{post.content}</p><div style={{ display: 'flex', gap: 8 }}><Button kind="ghost" onClick={() => run(() => service.react(post.id, '❤️'), loadPosts)}>❤️ {post.reaction_count}</Button><Button kind="ghost" onClick={() => run(() => service.comment(post.id, 'Gosto!'), loadPosts)}>Comentar</Button><span style={{ fontSize: 11, color: C.muted, alignSelf: 'center' }}>{post.comment_count} comentarios</span></div></Card>)}</div>;
    }

    if (tab === 'events') {
      return <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, .8fr) minmax(280px, 1.2fr)', gap: 16 }}><Card><form onSubmit={createEvent} style={{ display: 'grid', gap: 10 }}><strong>Criar evento</strong><Input placeholder="Titulo" value={eventForm.title} onChange={e => setEventForm({ ...eventForm, title: e.target.value })} required/><TextArea placeholder="Descricao" value={eventForm.description} onChange={e => setEventForm({ ...eventForm, description: e.target.value })}/><Field label="Inicio"><Input type="datetime-local" value={eventForm.starts_at} onChange={e => setEventForm({ ...eventForm, starts_at: e.target.value })} required/></Field><Field label="Fim"><Input type="datetime-local" value={eventForm.ends_at} onChange={e => setEventForm({ ...eventForm, ends_at: e.target.value })} required/></Field><Field label="Capacidade (0 = ilimitado)"><Input type="number" min="0" value={eventForm.capacity} onChange={e => setEventForm({ ...eventForm, capacity: Number(e.target.value) })}/></Field><Button type="submit">Criar evento</Button></form></Card><div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>{events.map(event => <Card key={event.id}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}><div><strong>{event.title}</strong><div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>{new Date(event.starts_at).toLocaleString('pt-PT')}</div></div><Button onClick={() => run(() => service.registerEvent(event.id), loadEvents)}>Inscrever</Button></div><p style={{ fontSize: 13, lineHeight: 1.5 }}>{event.description}</p><div style={{ fontSize: 11, color: C.muted }}>{event.registration_count}/{event.capacity || '∞'} inscritos</div></Card>)}</div></div>;
    }

    if (tab === 'organizations') {
      return <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, .7fr) minmax(260px, 1fr) minmax(280px, 1.2fr)', gap: 14 }}><div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}><Card><form onSubmit={createOrganization} style={{ display: 'grid', gap: 10 }}><strong>Criar empresa</strong><Input placeholder="Nome" value={orgForm.name} onChange={e => setOrgForm({ ...orgForm, name: e.target.value })} required/><TextArea placeholder="Descricao" value={orgForm.description} onChange={e => setOrgForm({ ...orgForm, description: e.target.value })}/><Button type="submit">Criar</Button></form></Card>{organizations.map(org => <ListRow key={org.id} active={selectedOrganization?.id === org.id} onClick={() => selectOrganization(org)}><strong>{org.name}</strong></ListRow>)}</div><Card><strong>Projetos</strong>{selectedOrganization && <form onSubmit={createProject} style={{ display: 'grid', gap: 8, margin: '12px 0' }}><Input placeholder="Novo projeto" value={projectForm.name} onChange={e => setProjectForm({ ...projectForm, name: e.target.value })} required/><Button type="submit">Criar projeto</Button></form>}{projects.map(project => <ListRow key={project.id} active={selectedProject?.id === project.id} onClick={() => selectProject(project)}><strong>{project.name}</strong></ListRow>)}</Card><Card><strong>Tarefas</strong>{selectedProject && <form onSubmit={createTask} style={{ display: 'flex', gap: 8, margin: '12px 0' }}><Input placeholder="Nova tarefa" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} required/><select value={taskForm.priority} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value })} style={{ borderRadius: 10, border: `1px solid ${C.line}` }}><option value="low">Baixa</option><option value="medium">Media</option><option value="high">Alta</option></select><Button type="submit">Criar</Button></form>}{tasks.map(task => <ListRow key={task.id} actions={<Button kind="ghost" onClick={() => toggleTask(task)}>{task.status === 'done' ? 'Reabrir' : 'Concluir'}</Button>}><strong>{task.title}</strong><div style={{ fontSize: 11, color: C.muted }}>{task.priority} · {task.status}</div></ListRow>)}</Card></div>;
    }

    if (tab === 'documents') {
      return <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}><Card><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><div><strong>Documentos privados</strong><div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>Imagens, PDFs, audio, video e ficheiros até 10 MB.</div></div><Button onClick={() => fileRef.current?.click()}>Enviar ficheiro</Button><input ref={fileRef} type="file" hidden onChange={uploadDocument}/></div></Card>{documents.map(document => <ListRow key={document.id} actions={<Button kind="ghost" onClick={() => downloadDocument(document)}>Baixar</Button>}><strong>{document.name}</strong><div style={{ fontSize: 11, color: C.muted }}>{document.mime_type} · {(document.size / 1024).toFixed(1)} KB</div></ListRow>)}</div>;
    }

    return <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, .8fr) minmax(300px, 1.2fr)', gap: 16, height: '100%' }}><div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}><Card><form onSubmit={createThread} style={{ display: 'grid', gap: 10 }}><strong>Novo topico</strong><Input placeholder="Titulo" value={threadForm.title} onChange={e => setThreadForm({ ...threadForm, title: e.target.value })} required/><TextArea placeholder="Conteudo" value={threadForm.content} onChange={e => setThreadForm({ ...threadForm, content: e.target.value })} required/><Button type="submit" disabled={!selectedServer}>Criar topico</Button></form></Card>{!selectedServer && <Empty>Escolha um servidor na aba Comunidades.</Empty>}{threads.map(thread => <ListRow key={thread.id} active={selectedThread?.id === thread.id} onClick={() => selectThread(thread)}><strong>{thread.title}</strong><div style={{ fontSize: 11, color: C.muted }}>{thread.post_count} respostas</div></ListRow>)}</div><Card style={{ display: 'flex', flexDirection: 'column' }}><strong>{selectedThread?.title || 'Topico'}</strong><div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, margin: '12px 0' }}>{selectedThread && <div style={{ padding: 12, borderRadius: 10, background: 'rgba(8,9,11,.04)' }}><b>{selectedThread.author.username}</b><p style={{ fontSize: 13, lineHeight: 1.6 }}>{selectedThread.content}</p></div>}{forumPosts.map(post => <div key={post.id}><b style={{ fontSize: 12 }}>{post.author.username}</b><p style={{ fontSize: 13, lineHeight: 1.6 }}>{post.content}</p></div>)}</div>{selectedThread && <div style={{ display: 'flex', gap: 8 }}><Input placeholder="Responder..." value={forumText} onChange={e => setForumText(e.target.value)}/><Button onClick={replyForum}>Responder</Button></div>}</Card></div>;
  }, [tab, servers, groups, posts, events, organizations, documents, selectedServer, selectedGroup, selectedOrganization, selectedProject, selectedChannel, selectedThread, channels, messages, projects, tasks, threads, forumPosts, serverForm, channelForm, groupForm, eventForm, orgForm, projectForm, taskForm, threadForm, messageText, postText, forumText, run, loadServers, loadGroups, loadPosts, loadEvents, loadOrganizations, loadDocuments, loadChannels, loadMessages, loadProjects, loadTasks, loadThreads, loadForumPosts, selectServer, joinServer, selectChannel, selectGroup, selectOrganization, selectProject, selectThread, sendMessage, createServer, createChannel, createGroup, publishPost, createEvent, createOrganization, createProject, createTask, toggleTask, uploadDocument, downloadDocument, createThread, replyForum]);

  return (
    <div className="eco-panel" style={{ position: 'fixed', inset: 12, zIndex: 80, borderRadius: 24, overflow: 'hidden', background: C.bg, backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', border: `1px solid ${C.line}`, boxShadow: '0 30px 80px rgba(8,9,11,.18)', color: C.text, fontFamily: '"Segoe UI Variable", "Segoe UI", system-ui, sans-serif', display: 'flex', flexDirection: 'column' }}>
      <style>{`@media(max-width:900px){.eco-panel{inset:0!important;border-radius:0!important}.eco-body{flex-direction:column!important}.eco-tabs{width:100%!important;flex-direction:row!important;overflow-x:auto!important;border-right:0!important;border-bottom:1px solid rgba(8,9,11,.1)!important;flex-shrink:0}.eco-tabs button{white-space:nowrap!important}.eco-grid>div{grid-template-columns:1fr!important;height:auto!important}.eco-main{padding:12px!important}}`}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', borderBottom: `1px solid ${C.line}`, background: C.panel }}><div style={{ flex: 1 }}><strong style={{ fontSize: 16 }}>Plataforma ChatAAEE</strong><div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>Pessoal · Social · Comunitario · Empresarial</div></div><Button kind="ghost" onClick={onClose} aria-label="Fechar plataforma"><Icon name="close"/></Button></div>
      <div className="eco-body" style={{ display: 'flex', flex: 1, minHeight: 0 }}><nav className="eco-tabs" style={{ width: 180, padding: 12, borderRight: `1px solid ${C.line}`, display: 'flex', flexDirection: 'column', gap: 4, background: 'rgba(255,255,255,.45)' }}>{TABS.map(([id, label, icon]) => <button key={id} onClick={() => setTab(id)} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '10px 12px', borderRadius: 10, border: 'none', background: tab === id ? '#08090b' : 'transparent', color: tab === id ? '#fff' : C.muted, font: 'inherit', fontSize: 12, cursor: 'pointer', textAlign: 'left' }}><Icon name={icon}/>{label}</button>)}</nav><main className="eco-main" style={{ flex: 1, minWidth: 0, overflow: 'auto', padding: 18 }}>{error && <div style={{ marginBottom: 12, padding: '10px 12px', borderRadius: 10, background: 'rgba(237,66,69,.1)', color: '#b91c1c', fontSize: 12 }}>{error}</div>}{loading && <div style={{ marginBottom: 12, fontSize: 11, color: C.muted }}>A carregar...</div>}<div className="eco-grid">{content}</div></main></div>
      <div style={{ padding: '8px 18px', borderTop: `1px solid ${C.line}`, fontSize: 10, color: C.muted, background: C.panel }}>Sessao: @{user?.username}</div>
    </div>
  );
}

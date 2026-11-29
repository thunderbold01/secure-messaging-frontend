function getPlugin() {
  return window.Capacitor?.Plugins?.UpdatePlugin || null;
}

export async function checkAppUpdate() {
  const plugin = getPlugin();
  const legacyAndroid = Boolean(window.AndroidBridge || window.Capacitor?.Plugins?.ContactsPlugin);
  if (!plugin?.getVersionCode && !legacyAndroid) return null;
  try {
    const currentCode = plugin?.getVersionCode ? Number(await plugin.getVersionCode()) : 0;
    const response = await fetch('/downloads/version.json', { cache: 'no-store' });
    if (!response.ok) return null;
    const remote = await response.json();
    if (Number(remote.versionCode) > currentCode) {
      return { ...remote, currentCode, fallback: !plugin?.update };
    }
  } catch (error) {}
  return null;
}

export async function installAppUpdate(url) {
  const plugin = getPlugin();
  if (plugin?.update) {
    await plugin.update(url);
    return;
  }
  if (!window.AndroidBridge && !window.Capacitor?.Plugins?.ContactsPlugin) {
    throw new Error('Atualizacao disponivel apenas no Android.');
  }
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ChatAAEE.apk';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

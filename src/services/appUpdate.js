function getPlugin() {
  return window.Capacitor?.Plugins?.UpdatePlugin || null;
}

export async function checkAppUpdate() {
  const plugin = getPlugin();
  if (!plugin?.getVersionCode) return null;
  try {
    const currentCode = Number(await plugin.getVersionCode());
    const response = await fetch('/downloads/version.json', { cache: 'no-store' });
    if (!response.ok) return null;
    const remote = await response.json();
    if (Number(remote.versionCode) > currentCode) {
      return { ...remote, currentCode };
    }
  } catch (error) {}
  return null;
}

export async function installAppUpdate(url) {
  const plugin = getPlugin();
  if (!plugin?.update) throw new Error('Atualizacao disponivel apenas no Android.');
  await plugin.update(url);
}

export function setupNativeAttention() {
  const plugin = window.Capacitor?.Plugins?.AttentionPlugin;
  const downloadPlugin = window.Capacitor?.Plugins?.DownloadPlugin;
  if (!plugin && !downloadPlugin) return false;
  window.chataaeeNative = {
    message: (data) => plugin.message(data || {}),
    call: (data) => plugin.call(data || {}),
    clear: () => plugin.clear(),
    download: (data) => downloadPlugin.save(data),
  };
  return true;
}

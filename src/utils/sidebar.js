export function getSidebarLayout(expanded, isMobile) {
  if (isMobile) {
    return { width: '100%', margin: 0, borderRadius: 0, expanded: true };
  }
  return {
    width: expanded ? 288 : 72,
    margin: 12,
    borderRadius: 24,
    expanded,
  };
}

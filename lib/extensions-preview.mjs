/** Fixed author fixtures; launching them never invokes an installed plug-in. */
export function createExtensionsPreview(items = [
  { key: 'fixture:tools:command', kind: 'command', id: 'inspect', title: 'Inspect library', description: null,
    pluginId: 'fixture.tools', pluginName: 'Fixture tools', ready: true, hasParameters: false, requiresConfirmation: false, invokeKey: 'fixture:tools:invoke' },
  { key: 'fixture:tools:page', kind: 'page', id: 'tools', title: 'Tools', description: null,
    pluginId: 'fixture.tools', pluginName: 'Fixture tools', ready: true, hasParameters: false, requiresConfirmation: false },
  { key: 'fixture:tools:settings', kind: 'settings', id: 'host-form', title: 'Tools settings', description: null,
    pluginId: 'fixture.tools', pluginName: 'Fixture tools', ready: true, hasParameters: false, requiresConfirmation: false },
]) {
  const supports = action => action === 'extensions:list' || action === 'extensions:launch' || action === 'extensions:invoke';
  const run = (action, payload = {}) => {
    if (action === 'extensions:launch') {
      if (!items.some(item => item.key === payload.key && item.launchable !== false)) throw Error('extension-unavailable');
      return null;
    }
    if (action === 'extensions:invoke') {
      if (!items.some(item => item.invokeKey && item.invokeKey === payload.key)) throw Error('extension-unavailable');
      return { preview: true, input: payload.input ?? null };
    }
    const page = payload.page ?? 1, pageSize = payload.pageSize ?? 40;
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 100) throw Error('invalid-payload');
    const search = String(payload.search ?? '').trim().toLowerCase();
    const matches = items.filter(item => (payload.kind ? item.kind === payload.kind
      : payload.scope === 'all' || item.kind === 'command' || item.kind === 'page')
      && (payload.pluginId === undefined || item.pluginId === payload.pluginId)
      && (payload.exported === undefined || payload.exported === Boolean(item.invokeKey))
      && (!search || `${item.pluginName} ${item.title} ${item.description ?? ''}`.toLowerCase().includes(search)));
    const offset = (page - 1) * pageSize;
    return { page, pageSize, total: matches.length, hasMore: offset + pageSize < matches.length,
      items: matches.slice(offset, offset + pageSize).map(item => ({
        placement: null, sourceId: 'local', itemId: item.pluginId, pluginVersion: '1.0.0', launchable: true, ...item,
      })) };
  };
  return { supports, run };
}

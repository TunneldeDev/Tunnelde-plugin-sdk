import type { ProxyGroupInput, ProxyRoute, ProxyRouteForHost, RevisionedProxyGroup, RevisionedProxyRoute, ProxyRuntime, ProxyConnection, ProxyTunAttachment } from "./contract.mjs";

export interface ProxyMethodMap {
  "proxy.routes.saveForHost": [{ route: ProxyRouteForHost; expectedRevision?: string }, RevisionedProxyRoute];
  "proxy.groups.list": [{ hostId?: string }, RevisionedProxyGroup[]];
  "proxy.groups.save": [{ group: ProxyGroupInput; expectedRevision?: string }, RevisionedProxyGroup];
  "proxy.groups.remove": [{ id: string; expectedRevision: string }, null];
  "proxy.routes.list": [{ groupId?: string }, RevisionedProxyRoute[]];
  "proxy.routes.save": [{ route: ProxyRoute; expectedRevision?: string }, RevisionedProxyRoute];
  "proxy.routes.remove": [{ id: string; expectedRevision: string }, null];
  "proxy.runtime.list": [Record<string, never>, ProxyRuntime[]];
  "proxy.runtime.start": [{ groupId: string; expectedRevision?: string }, ProxyRuntime];
  "proxy.runtime.stop": [{ groupId: string; expectedRevision?: string; runtimeId?: string }, null];
  "proxy.connections.list": [{ groupId?: string }, ProxyConnection[]];
  "proxy.connections.close": [{ id: string }, null];
  "proxy.tun.attach": [{ groupId: string }, ProxyTunAttachment];
}

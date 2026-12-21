/** Experimental host-owned proxy data. Stored password verifiers are excluded. */
export interface ProxyGroup {
  id: string;
  hostId: string;
  name: string;
  listenHost: string;
  listenPort: number;
  socksEnabled: boolean;
  httpPort: number;
  httpEnabled: boolean;
  mixedPort: number;
  mixedEnabled: boolean;
  authMode: string;
  authUsername: string;
  missPolicy: "direct" | "remote" | "reject";
  autoStart: boolean;
  autoRetry: boolean;
}
export interface ProxyGroupInput {
  id: string;
  hostId: string;
  name: string;
  listenHost: string;
  listenPort: number;
  socksEnabled?: boolean;
  httpPort?: number;
  httpEnabled?: boolean;
  mixedPort?: number;
  mixedEnabled?: boolean;
  authMode: string;
  authUsername?: string;
  authPassword?: string | null;
  missPolicy: "direct" | "remote" | "reject";
  autoStart: boolean;
  autoRetry: boolean;
}
export interface RevisionedProxyGroup extends ProxyGroup { revision: string }
export type ProxyPortMatch = number | { start: number; end: number };
export interface ProxyRoute {
  id: string;
  groupId: string;
  name: string;
  mode: "group" | "dedicated";
  matchHost: string;
  matchPort?: number;
  matchPorts?: ProxyPortMatch[];
  targetHost: string;
  targetPort?: number;
  bindHost?: string;
  bindPort?: number;
}
export interface ProxyRouteForHost {
  id: string;
  hostId: string;
  name: string;
  mode: "group" | "dedicated";
  matchHost: string;
  matchPort?: number;
  matchPorts?: ProxyPortMatch[];
  targetHost: string;
  targetPort?: number;
  bindHost?: string;
  bindPort?: number;
}
export interface RevisionedProxyRoute extends ProxyRoute { revision: string }
export interface ProxyRuntime {
  groupId: string;
  hostId: string;
  sessionId: string;
  socksEndpoint: string | null;
  httpEndpoint: string | null;
  mixedEndpoint: string | null;
  activeConnections: number;
  exposureWarning: boolean;
  startedAt: number;
  revision: string;
}
export interface ProxyConnection {
  id: string;
  groupId: string;
  routeId: string | null;
  source: string;
  target: string;
  bytesUp: number;
  bytesDown: number;
  startedAt: number;
  status: string;
  error: string | null;
}
/** One-time endpoint credentials require proxy.tun authorization. */
export interface ProxyTunAttachment {
  groupId: string;
  revision: string;
  socksEndpoint: string;
  username: string | null;
  password: string | null;
  routes: RevisionedProxyRoute[];
}

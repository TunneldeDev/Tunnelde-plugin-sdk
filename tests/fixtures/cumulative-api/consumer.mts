import type { Host, HostMethodMap, FontCatalogue, ProxyGroupInput, ProxyRoute, RevisionedProxyGroup, RevisionedProxyRoute, ProxyRuntime, ProxyConnection, ProxyTunAttachment, NativeWorkspaceWindow, NativeWorkspaceSnapshot, NativeWindowCloseResult, NativePanelMoveResult, ProfileValues, PluginWorkspaceSnapshot } from "../../../sdk/tunnelde-plugin.mjs";
import type { NativeWorkspaceSnapshot as UiWindows, FrontendViewContext, FrontendViewInstance, PluginLocalization, ProfileValues as UiProfileValues } from "../../../sdk/tunnelde-ui.mjs";

declare const host: Host, group: ProxyGroupInput, route: ProxyRoute;
declare const viewContext: FrontendViewContext, view: FrontendViewInstance;
const fonts: FontCatalogue = await host.call("fonts.catalogue", {});
const groups: RevisionedProxyGroup[] = await host.call("proxy.groups.list", {});
const savedGroup: RevisionedProxyGroup = await host.call("proxy.groups.save", { group });
const removedGroup: null = await host.call("proxy.groups.remove", { id: savedGroup.id, expectedRevision: savedGroup.revision });
const routes: RevisionedProxyRoute[] = await host.call("proxy.routes.list", { groupId: savedGroup.id });
const savedRoute: RevisionedProxyRoute = await host.call("proxy.routes.save", { route });
const forHost: RevisionedProxyRoute = await host.call("proxy.routes.saveForHost", {
  route: { id: "route", hostId: "host", name: "Route", mode: "group", matchHost: "example.org", matchPorts: [443, { start: 8000, end: 8080 }], targetHost: "localhost" },
});
const removedRoute: null = await host.call("proxy.routes.remove", { id: savedRoute.id, expectedRevision: savedRoute.revision });
const runtimes: ProxyRuntime[] = await host.call("proxy.runtime.list", {});
const started: ProxyRuntime = await host.call("proxy.runtime.start", { groupId: savedGroup.id });
const stopped: null = await host.call("proxy.runtime.stop", { groupId: savedGroup.id, expectedRevision: savedGroup.revision });
const connections: ProxyConnection[] = await host.call("proxy.connections.list", {});
const closed: null = await host.call("proxy.connections.close", { id: "connection" });
const attached: ProxyTunAttachment = await host.call("proxy.tun.attach", { groupId: savedGroup.id });
const launched: number = await host.call("monitor.launch", { sessionId: "session", command: "pwd", cwd: "/" });
const killed: null = await host.call("monitor.killTree", { sessionId: "session", pid: launched, expectedStartTicks: 123 });
const executable: string = await host.call("monitor.executable", { sessionId: "session", pid: launched, expectedStartTicks: 123 });
const windows: NativeWorkspaceSnapshot = await host.call("workspace.windows.list", {});
const observed: NativeWorkspaceSnapshot = await host.call("workspace.windows.observe", { revision: windows.revision });
const created: NativeWorkspaceWindow = await host.call("workspace.windows.create", {});
const closeResult: NativeWindowCloseResult = await host.call("workspace.windows.close", { windowId: created.id });
const moved: NativePanelMoveResult = await host.call("workspace.panels.moveToWindow", {
  panelId: "panel", windowId: created.id, expectedOwner: { windowId: "main", generation: 1 },
});
const ownership: NativeWorkspaceSnapshot = await host.call("workspace.panels.ownership", {});
const uiWindows: UiWindows = windows;
const strictKill: HostMethodMap["monitor.killTree"][0] = { sessionId: "session", pid: 42, expectedStartTicks: 123 };
// @ts-expect-error process tree operations require the identity fence
const missingIdentity: HostMethodMap["monitor.killTree"][0] = { sessionId: "session", pid: 42 };
// @ts-expect-error removing a proxy group requires its revision
const missingRevision: HostMethodMap["proxy.groups.remove"][0] = { id: "group" };
// @ts-expect-error stored proxy passwords are absent from read results
savedGroup.authPassword;
// @ts-expect-error native font paths are absent from the catalogue
fonts.items[0].path;
// @ts-expect-error native document tokens are absent from window metadata
created.document;
// @ts-expect-error frozen workspace v1 excludes native-window metadata
const frozenWindow: keyof PluginWorkspaceSnapshot = "windows";
declare const profile: ProfileValues, localization: PluginLocalization;
const uiProfile: UiProfileValues = profile;
const language: "system" | "zh-CN" | "en-US" = profile.general.language;
void [fonts, groups, savedGroup, removedGroup, routes, savedRoute, forHost, removedRoute, runtimes, started, stopped, connections, closed, attached, launched, killed, executable, windows, observed, created, closeResult, moved, ownership, uiWindows, strictKill, missingIdentity, missingRevision, frozenWindow, uiProfile, language, localization, viewContext, view];

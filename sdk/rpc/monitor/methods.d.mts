export interface MonitorMethodMap {
  "monitor.launch": [{ sessionId: string; command: string; cwd: string }, number];
  "monitor.killTree": [{ sessionId: string; pid: number; expectedStartTicks: number }, null];
  "monitor.executable": [{ sessionId: string; pid: number; expectedStartTicks: number }, string];
  "monitor.system": [Record<string, never>, unknown];
  "monitor.stats": [{ sessionId: string }, unknown];
  "monitor.processes": [{ sessionId: string }, unknown];
  "monitor.kill": [{ sessionId: string; pid: number }, null];
}

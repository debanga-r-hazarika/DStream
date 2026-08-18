import { DSTREAM_VERSION, ServerConfig, ServerStatusInfo } from '@dstream/shared';
import { formatLanUrl, scanNetworkInterfaces } from '../utils/network.js';

export class ServerStatusManager {
  private status: ServerStatusInfo['status'] = 'stopped';
  private config: ServerConfig;
  private startTime: Date = new Date();

  constructor(config: ServerConfig) {
    this.config = config;
  }

  public setStatus(status: ServerStatusInfo['status']): void {
    this.status = status;
    if (status === 'running') {
      this.startTime = new Date();
    }
  }

  public getStatus(): ServerStatusInfo {
    const network = scanNetworkInterfaces();
    const lanUrl = formatLanUrl(network.primaryLanIp, this.config.port);
    const uptimeSeconds =
      this.status === 'running' ? Math.floor((Date.now() - this.startTime.getTime()) / 1000) : 0;

    return {
      status: this.status,
      version: DSTREAM_VERSION,
      host: this.config.host,
      port: this.config.port,
      primaryLanIp: network.primaryLanIp,
      lanUrl,
      availableLanIps: network.availableLanIps,
      mediaRoot: this.config.mediaRoot,
      uptimeSeconds,
    };
  }
}

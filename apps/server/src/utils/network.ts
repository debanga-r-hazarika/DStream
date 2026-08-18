import os from 'node:os';
import { NetworkInterfaceInfo } from '@dstream/shared';

const VIRTUAL_INTERFACE_PATTERNS = [
  /vEthernet/i,
  /WSL/i,
  /VirtualBox/i,
  /VMware/i,
  /Docker/i,
  /Hyper-V/i,
  /Npcap/i,
  /Loopback/i,
  /Host-only/i,
  /Bluetooth/i,
  /Pseudo/i,
  /Teredo/i,
];

export function isVirtualInterface(name: string): boolean {
  return VIRTUAL_INTERFACE_PATTERNS.some((pattern) => pattern.test(name));
}

export function isPrivateIPv4(address: string): boolean {
  if (!address || address === '127.0.0.1' || address.startsWith('169.254.')) {
    return false;
  }
  // Standard RFC1918 private IPv4 ranges:
  // 10.0.0.0 - 10.255.255.255
  // 172.16.0.0 - 172.31.255.255
  // 192.168.0.0 - 192.168.255.255
  if (address.startsWith('10.')) return true;
  if (address.startsWith('192.168.')) return true;
  if (address.startsWith('172.')) {
    const parts = address.split('.');
    if (parts.length >= 2) {
      const secondOctet = Number.parseInt(parts[1] ?? '0', 10);
      if (secondOctet >= 16 && secondOctet <= 31) {
        return true;
      }
    }
  }
  return false;
}

export function scanNetworkInterfaces(
  interfacesDict: Record<string, os.NetworkInterfaceInfo[] | undefined> = os.networkInterfaces(),
): {
  primaryLanIp: string;
  availableLanIps: string[];
  interfaces: NetworkInterfaceInfo[];
} {
  const allInterfaces: NetworkInterfaceInfo[] = [];
  const physicalPrivateIps: { name: string; address: string }[] = [];
  const fallbackPrivateIps: { name: string; address: string }[] = [];

  for (const [name, infos] of Object.entries(interfacesDict)) {
    if (!infos) continue;

    const isVirtual = isVirtualInterface(name);

    for (const info of infos) {
      const rawFamily = (info as { family: string | number }).family;
      const familyStr = (
        typeof rawFamily === 'number' ? (rawFamily === 4 ? 'IPv4' : 'IPv6') : String(rawFamily)
      ) as 'IPv4' | 'IPv6';

      allInterfaces.push({
        name,
        address: info.address,
        family: familyStr,
        isVirtual,
      });

      if (familyStr === 'IPv4' && !info.internal && isPrivateIPv4(info.address)) {
        if (!isVirtual) {
          physicalPrivateIps.push({ name, address: info.address });
        } else {
          fallbackPrivateIps.push({ name, address: info.address });
        }
      }
    }
  }

  const availableLanIps = [
    ...physicalPrivateIps.map((i) => i.address),
    ...fallbackPrivateIps.map((i) => i.address),
  ];

  const primaryLanIp =
    physicalPrivateIps[0]?.address ?? fallbackPrivateIps[0]?.address ?? '127.0.0.1';

  return {
    primaryLanIp,
    availableLanIps,
    interfaces: allInterfaces,
  };
}

export function formatLanUrl(ip: string, port: number): string {
  return `http://${ip}:${port}`;
}

import { describe, expect, it } from 'vitest';
import { isPrivateIPv4, isVirtualInterface, scanNetworkInterfaces } from '../utils/network';

describe('Network Interface Utilities', () => {
  it('should correctly identify virtual network interface names', () => {
    expect(isVirtualInterface('vEthernet (WSL)')).toBe(true);
    expect(isVirtualInterface('VirtualBox Host-Only Ethernet Adapter')).toBe(true);
    expect(isVirtualInterface('VMware Network Adapter VMnet1')).toBe(true);
    expect(isVirtualInterface('docker0')).toBe(true);

    expect(isVirtualInterface('Wi-Fi')).toBe(false);
    expect(isVirtualInterface('Ethernet')).toBe(false);
    expect(isVirtualInterface('Local Area Connection')).toBe(false);
  });

  it('should correctly validate private IPv4 addresses', () => {
    expect(isPrivateIPv4('192.168.1.100')).toBe(true);
    expect(isPrivateIPv4('10.0.0.5')).toBe(true);
    expect(isPrivateIPv4('172.16.0.1')).toBe(true);

    expect(isPrivateIPv4('127.0.0.1')).toBe(false);
    expect(isPrivateIPv4('169.254.10.20')).toBe(false);
    expect(isPrivateIPv4('8.8.8.8')).toBe(false);
  });

  it('should scan network interfaces and return primary LAN IP and available IPs', () => {
    const mockInterfaces = {
      'Wi-Fi': [
        {
          address: '192.168.1.50',
          netmask: '255.255.255.0',
          family: 'IPv4' as const,
          mac: '00:00:00:00:00:00',
          internal: false,
          cidr: '192.168.1.50/24',
        },
      ],
      'vEthernet (WSL)': [
        {
          address: '172.28.0.1',
          netmask: '255.255.240.0',
          family: 'IPv4' as const,
          mac: '00:00:00:00:00:00',
          internal: false,
          cidr: '172.28.0.1/20',
        },
      ],
      Loopback: [
        {
          address: '127.0.0.1',
          netmask: '255.0.0.0',
          family: 'IPv4' as const,
          mac: '00:00:00:00:00:00',
          internal: true,
          cidr: '127.0.0.1/8',
        },
      ],
    };

    const result = scanNetworkInterfaces(mockInterfaces);
    expect(result.primaryLanIp).toBe('192.168.1.50');
    expect(result.availableLanIps).toContain('192.168.1.50');
    expect(result.availableLanIps).toContain('172.28.0.1');
    expect(result.availableLanIps).not.toContain('127.0.0.1');
  });

  it('should fall back to 127.0.0.1 if no private IPv4 addresses are present', () => {
    const mockInterfaces = {
      Loopback: [
        {
          address: '127.0.0.1',
          netmask: '255.0.0.0',
          family: 'IPv4' as const,
          mac: '00:00:00:00:00:00',
          internal: true,
          cidr: '127.0.0.1/8',
        },
      ],
    };

    const result = scanNetworkInterfaces(mockInterfaces);
    expect(result.primaryLanIp).toBe('127.0.0.1');
  });
});

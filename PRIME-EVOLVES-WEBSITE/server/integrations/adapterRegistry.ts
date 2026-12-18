import type { BrokerAdapter } from './brokerAdapter.js';

/**
 * Provider-independent adapter registry.
 * Production starts empty until an approved broker adapter is implemented
 * and explicitly registered. Automated tests may register mock adapters.
 */
export class BrokerAdapterRegistry {
  private readonly adapters = new Map<string, BrokerAdapter>();

  register(adapter: BrokerAdapter): void {
    this.adapters.set(adapter.code.trim().toUpperCase(), adapter);
  }

  unregister(code: string): boolean {
    return this.adapters.delete(code.trim().toUpperCase());
  }

  resolve(code: string): BrokerAdapter | null {
    return this.adapters.get(code.trim().toUpperCase()) ?? null;
  }

  listRegisteredCodes(): string[] {
    return Array.from(this.adapters.keys()).sort();
  }
}

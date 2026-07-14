import type { AuditBus, AuditEvent } from '@assistiq/contracts';

/**
 * In-memory audit bus. The web app subscribes for live governance views;
 * the console exports JSONL from it. This implementation is final (not a stub).
 */
export class InMemoryAuditBus implements AuditBus {
  private events: AuditEvent[] = [];
  private listeners = new Set<(event: AuditEvent) => void>();

  emit(event: AuditEvent): void {
    this.events.push(event);
    for (const l of this.listeners) l(event);
  }

  subscribe(listener: (event: AuditEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getAll(): AuditEvent[] {
    return [...this.events];
  }

  toJsonl(): string {
    return this.events.map((e) => JSON.stringify(e)).join('\n');
  }

  clear(): void {
    this.events = [];
  }
}

/** Module-level singleton shared by demo, governance console, and evals in one browser session. */
export const globalAuditBus = new InMemoryAuditBus();

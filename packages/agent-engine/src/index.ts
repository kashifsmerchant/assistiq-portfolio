/**
 * @assistiq/agent-engine — public surface.
 *
 * PHASE-0 STATUS: `InMemoryAuditBus` is final. `createEngine` is a
 * compile-clean STUB so Agent B can build UI plumbing; Agent A replaces the
 * internals (pipeline, policy engine, middleware, providers) per
 * SPEC-AIQ-CARD-AC-GR-001 while keeping this export surface identical.
 */
export { InMemoryAuditBus, globalAuditBus } from './audit-bus';
export { createEngine } from './engine';

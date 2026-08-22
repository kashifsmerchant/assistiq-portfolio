import { createEngine } from '@virtual-assistant/agent-engine';
import type { AgentEngine } from '@virtual-assistant/contracts';

/**
 * Module-level engine singleton (Plan A2: engine runs client-side; one
 * in-memory audit bus + zustand stores shared across routes within a
 * browser session).
 */
export const engine: AgentEngine = createEngine();

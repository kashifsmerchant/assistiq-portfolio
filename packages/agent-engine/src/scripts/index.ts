import type { ScenarioId } from '@virtual-assistant/contracts';
import type { ScenarioScript } from './types';
import { S1 } from './s1';
import { S2 } from './s2';
import { S3 } from './s3';
import { S4 } from './s4';
import { S5 } from './s5';
import { S6 } from './s6';

export type { ScenarioScript, ScriptedStep } from './types';

/** The six fully scripted demo scenarios (docs/DOMAIN.md §7). */
export const SCENARIO_SCRIPTS: Record<ScenarioId, ScenarioScript> = {
  S1,
  S2,
  S3,
  S4,
  S5,
  S6,
};

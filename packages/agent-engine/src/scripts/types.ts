import type {
  A2UIComponent,
  EngineConfig,
  PlannedToolCall,
  ReflectStage,
  ScenarioId,
  SenseStage,
} from '@virtual-assistant/contracts';

/**
 * Scripted scenario shape (mock mode). THE COPY IS THE PRODUCT: warm,
 * plain-language microcopy honoring the five UX principles. Planned tool
 * calls carry REAL params — every ALLOW/DENY in the demo comes from the real
 * policy engine, never from the script.
 */
export interface ScriptedStep {
  /** The member input that triggers this step (null = proactive opening). */
  trigger: string | null;
  /** What kind of input the UI is expected to send for this step. */
  expects?: 'chip' | 'confirm' | 'form' | 'upload';
  /**
   * Config change that is part of the scripted world for this beat (e.g. S3's
   * "profile changed 30 min ago" toggle). Applied when the step is consumed so
   * evals stay deterministic; the governance-console toggle does the same live.
   */
  configPatch?: Partial<EngineConfig>;
  sense: SenseStage;
  plan: string[];
  toolCalls: PlannedToolCall[];
  components: A2UIComponent[];
  /**
   * Beat-specific kind explanation appended when L4 blocks this step's input
   * (the engine supplies the GuardrailNoticeCard with BLOCKED_INPUT_MESSAGE).
   */
  onBlockText?: string;
  reflect: ReflectStage;
  suggestions: string[];
  scenarioComplete: boolean;
}

export interface ScenarioScript {
  id: ScenarioId;
  steps: ScriptedStep[];
}

let n = 0;
/** Stable component ids for React keys / trace cross-referencing. */
export const cid = (slug: string): string => `${slug}-${(++n).toString(36).padStart(3, '0')}`;

export const text = (slug: string, markdown: string): A2UIComponent => ({
  id: cid(slug),
  kind: 'text',
  markdown,
});

import { create } from 'zustand';
import type {
  A2UIComponent,
  EngineSession,
  GuardrailId,
  ScenarioId,
  TraceTurn,
  UserTurnInput,
} from '@virtual-assistant/contracts';
import { globalAuditBus } from '@virtual-assistant/agent-engine';
import { engine } from './engine';

/**
 * Shared state architecture (Plan A2 / D-003): module-level zustand stores so
 * /demo and /governance see the same governance state within a browser
 * session. The kill switch persists in sessionStorage (SSR-guarded); traces
 * and fired-counts live in memory alongside the audit bus.
 */

const KILL_SWITCH_KEY = 'virtual-assistant.killSwitch';

const readPersistedKillSwitch = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(KILL_SWITCH_KEY) === '1';
  } catch {
    return false;
  }
};

const persistKillSwitch = (enabled: boolean): void => {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(KILL_SWITCH_KEY, enabled ? '1' : '0');
  } catch {
    /* storage unavailable (private mode) — in-memory state still works */
  }
};

/** Live engine sessions; the kill switch is applied to these via updateConfig. */
const liveSessions = new Set<EngineSession>();

export const registerSession = (s: EngineSession): void => {
  liveSessions.add(s);
};
export const unregisterSession = (s: EngineSession): void => {
  liveSessions.delete(s);
};

export type FiredCounts = Partial<Record<GuardrailId, number>>;

interface GovernanceState {
  killSwitchEnabled: boolean;
  /** Every TraceTurn produced this browser session (all scenarios). */
  traces: TraceTurn[];
  /** Live tally of guardrail `fired` events across all traces. */
  firedCounts: FiredCounts;
  hydrated: boolean;
  setKillSwitch: (enabled: boolean) => void;
  recordTrace: (trace: TraceTurn) => void;
  hydrate: () => void;
}

const tallyFired = (counts: FiredCounts, trace: TraceTurn): FiredCounts => {
  const next: FiredCounts = { ...counts };
  const events = [
    ...trace.inputGuardrails,
    ...trace.act.flatMap((a) => a.guardrailEvents),
    ...trace.outputGuardrails,
  ];
  for (const e of events) {
    if (e.status === 'fired') next[e.id] = (next[e.id] ?? 0) + 1;
  }
  return next;
};

export const useGovernanceStore = create<GovernanceState>((set, get) => ({
  killSwitchEnabled: false,
  traces: [],
  firedCounts: {},
  hydrated: false,
  setKillSwitch: (enabled) => {
    persistKillSwitch(enabled);
    for (const s of liveSessions) s.updateConfig({ killSwitchEnabled: enabled });
    set({ killSwitchEnabled: enabled });
  },
  recordTrace: (trace) =>
    set((state) => ({
      traces: [...state.traces, trace],
      firedCounts: tallyFired(state.firedCounts, trace),
    })),
  hydrate: () => {
    if (get().hydrated) return;
    set({ killSwitchEnabled: readPersistedKillSwitch(), hydrated: true });
  },
}));

// ---------------------------------------------------------------------------
// Demo session store
// ---------------------------------------------------------------------------

export interface ChatMessage {
  id: string;
  role: 'member' | 'agent';
  /** Member messages carry text; agent messages carry A2UI components. */
  text?: string;
  components?: A2UIComponent[];
}

let msgCounter = 0;
const nextMsgId = () => `msg-${(++msgCounter).toString(36).padStart(4, '0')}`;

const previewOf = (input: UserTurnInput): string => {
  switch (input.type) {
    case 'text':
    case 'chip':
      return input.text;
    case 'confirm':
      return input.confirmed ? 'Yes — go ahead.' : 'No — cancel that.';
    case 'form-submit':
      return 'Looks right — submit it.';
    case 'upload':
      return `Uploaded photo: ${input.fileLabel}`;
  }
};

interface DemoState {
  scenarioId: ScenarioId | null;
  session: EngineSession | null;
  messages: ChatMessage[];
  suggestions: string[];
  /** Traces for the CURRENT session only (the trace panel view). */
  traces: TraceTurn[];
  sessionCostUsd: number;
  scenarioComplete: boolean;
  busy: boolean;
  error: string | null;
  profileChangedRecently: boolean;
  /** Component ids of confirmation dialogs / forms / uploads already acted on. */
  resolvedComponents: Record<string, 'confirmed' | 'cancelled' | 'submitted' | 'uploaded'>;
  startScenario: (id: ScenarioId) => Promise<void>;
  sendInput: (input: UserTurnInput) => Promise<void>;
  setProfileChangedRecently: (v: boolean) => void;
  resolveComponent: (componentId: string, outcome: DemoState['resolvedComponents'][string]) => void;
  reset: () => void;
}

export const useDemoStore = create<DemoState>((set, get) => {
  const applyResult = (result: {
    components: A2UIComponent[];
    trace: TraceTurn;
    suggestions: string[];
    scenarioComplete: boolean;
  }) => {
    useGovernanceStore.getState().recordTrace(result.trace);
    const turnCost = result.trace.act.reduce((sum, a) => sum + a.costUsd, 0);
    set((state) => ({
      messages: [
        ...state.messages,
        { id: nextMsgId(), role: 'agent', components: result.components },
      ],
      suggestions: result.suggestions,
      traces: [...state.traces, result.trace],
      sessionCostUsd: state.sessionCostUsd + turnCost,
      scenarioComplete: result.scenarioComplete,
    }));
  };

  return {
    scenarioId: null,
    session: null,
    messages: [],
    suggestions: [],
    traces: [],
    sessionCostUsd: 0,
    scenarioComplete: false,
    busy: false,
    error: null,
    profileChangedRecently: false,
    resolvedComponents: {},

    startScenario: async (id) => {
      const prev = get().session;
      if (prev) unregisterSession(prev);
      const gov = useGovernanceStore.getState();
      const session = engine.createSession({
        scenarioId: id,
        config: {
          killSwitchEnabled: gov.killSwitchEnabled,
          profileChangedRecently: get().profileChangedRecently,
        },
      });
      registerSession(session);
      set({
        scenarioId: id,
        session,
        messages: [],
        suggestions: [],
        traces: [],
        sessionCostUsd: 0,
        scenarioComplete: false,
        busy: true,
        error: null,
        resolvedComponents: {},
      });
      try {
        const result = await session.open();
        applyResult(result);
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Session failed to open.' });
      } finally {
        set({ busy: false });
      }
    },

    sendInput: async (input) => {
      const { session, busy } = get();
      if (!session || busy) return;
      set((state) => ({
        busy: true,
        error: null,
        suggestions: [],
        messages: [...state.messages, { id: nextMsgId(), role: 'member', text: previewOf(input) }],
      }));
      try {
        const result = await session.send(input);
        applyResult(result);
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Turn failed.' });
      } finally {
        set({ busy: false });
      }
    },

    setProfileChangedRecently: (v) => {
      get().session?.updateConfig({ profileChangedRecently: v });
      set({ profileChangedRecently: v });
    },

    resolveComponent: (componentId, outcome) =>
      set((state) => ({
        resolvedComponents: { ...state.resolvedComponents, [componentId]: outcome },
      })),

    reset: () => {
      const prev = get().session;
      if (prev) unregisterSession(prev);
      set({
        scenarioId: null,
        session: null,
        messages: [],
        suggestions: [],
        traces: [],
        sessionCostUsd: 0,
        scenarioComplete: false,
        busy: false,
        error: null,
        resolvedComponents: {},
      });
    },
  };
});

/** Re-exported so UI code has one import site for the shared bus. */
export const auditBus = globalAuditBus;

import { create } from 'zustand';

export interface PlanStep {
  step_id: string;
  title: string;
  rationale: string;
  action: {
    type: string;
    id: string;
    risk?: { level: string; reasons: string[] };
    preview?: { summary: string; effects: string[] };
    payload: Record<string, unknown>;
  };
}

export interface RAPPlan {
  goal: string;
  steps: PlanStep[];
}

export interface PlanMessage {
  protocol: string;
  version: string;
  session_id: string;
  plan: RAPPlan;
}

interface AppState {
  readyState: { status: string; message?: string };
  onboardingSkipped: boolean;
  currentSessionId: string | null;
  sessions: { id: string; title: string; created_at: string }[];
  planStream: string;
  plan: PlanMessage | null;
  planError: string | null;
  pendingStepIndex: number;
  approvedStepIds: string[];
  actions: unknown[];
  activityRefreshAt: number;
  setReadyState: (s: { status: string; message?: string }) => void;
  setOnboardingSkipped: (v: boolean) => void;
  setCurrentSession: (id: string | null) => void;
  setSessions: (s: { id: string; title: string; created_at: string }[]) => void;
  appendPlanChunk: (chunk: string) => void;
  setPlan: (p: PlanMessage | null) => void;
  setPlanError: (e: string | null) => void;
  setPendingStepIndex: (i: number) => void;
  setApprovedStepIds: (ids: string[] | ((prev: string[]) => string[])) => void;
  setActions: (a: unknown[]) => void;
  refreshActivity: () => void;
  resetPlanStream: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  readyState: { status: 'checking' },
  onboardingSkipped: false,
  currentSessionId: null,
  sessions: [],
  planStream: '',
  plan: null,
  planError: null,
  pendingStepIndex: 0,
  approvedStepIds: [],
  actions: [],
  activityRefreshAt: 0,
  setReadyState: (s) => set({ readyState: s }),
  setOnboardingSkipped: (v) => set({ onboardingSkipped: v }),
  setCurrentSession: (id) => set({ currentSessionId: id }),
  setSessions: (s) => set({ sessions: s }),
  appendPlanChunk: (chunk) => set((state) => ({ planStream: state.planStream + chunk })),
  setPlan: (p) => set({ plan: p, planError: null, approvedStepIds: [] }),
  setPlanError: (e) => set({ planError: e }),
  setPendingStepIndex: (i) => set({ pendingStepIndex: i }),
  setApprovedStepIds: (ids) => set((state) => ({ approvedStepIds: typeof ids === 'function' ? ids(state.approvedStepIds) : ids })),
  setActions: (a) => set({ actions: a }),
  refreshActivity: () => set({ activityRefreshAt: Date.now() }),
  resetPlanStream: () => set({ planStream: '' }),
}));

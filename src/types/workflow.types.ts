export type WorkflowStatus = 'ON' | 'OFF' | 'WAITING_FOR_APP';
export type WorkflowCategory = 'SALES' | 'COLLECTIONS' | 'RETENTION' | 'MARKETING' | 'INSIGHTS';
export type WorkflowRunStatus =
  | 'RUNNING'
  | 'WAITING'
  | 'WAITING_APPROVAL'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'FAILED';

export type WorkflowNodeType =
  | 'send_whatsapp'
  | 'ai_message'
  | 'wait'
  | 'condition'
  | 'update_lead'
  | 'create_task'
  | 'notify_owner'
  | 'broadcast_whatsapp'
  | 'app_action'
  | 'ai_call';

export interface WorkflowStepSummary {
  id: string;
  type: WorkflowNodeType;
  label: string;
  detail: string;
}

export interface WorkflowListItem {
  id: string;
  templateKey: string;
  name: string;
  description: string;
  category: WorkflowCategory;
  status: WorkflowStatus;
  requiredApps: string[];
  missingApps: string[];
  triggerLabel: string;
  steps: WorkflowStepSummary[];
  runCount: number;
  activeRuns: number;
  runsToday: number;
  lastRunAt: string | null;
  userEdited: boolean;
}

export interface WorkflowNodeDetail extends WorkflowStepSummary {
  editableText: string | null;
}

export interface WorkflowDetail {
  id: string;
  templateKey: string;
  name: string;
  description: string;
  category: WorkflowCategory;
  status: WorkflowStatus;
  requiredApps: string[];
  missingApps: string[];
  triggerLabel: string;
  nodes: WorkflowNodeDetail[];
  edges: Array<{ from: string; to: string; when?: 'true' | 'false' }>;
  runCount: number;
  lastRunAt: string | null;
  userEdited: boolean;
}

export interface WorkflowRunStep {
  id: string;
  nodeId: string;
  label: string;
  type: string;
  status: string;
  output: unknown;
  error: string | null;
  at: string;
}

export interface WorkflowRunItem {
  id: string;
  status: WorkflowRunStatus;
  subjectType: string;
  lead: { id: string; name: string; phone: string } | null;
  currentStep: string | null;
  waitUntil: string | null;
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
  steps: WorkflowRunStep[];
}

export interface UpdateWorkflowPayload {
  enabled?: boolean;
  messages?: Record<string, string>;
}

export interface BlueprintApp {
  appKey: string;
  reason: string;
  required: boolean;
  connected: boolean;
}

export interface BlueprintChecklistItem {
  key: string;
  label: string;
  done: boolean;
  action: 'CONNECT_APP' | 'ADD_UPI';
  appKey: string;
}

export interface BlueprintQuickAction {
  key?: string;
  label: string;
  prompt?: string;
}

export interface BusinessBlueprint {
  industryKey: string;
  industryLabel: string;
  summary: string;
  kpis: string[];
  apps: BlueprintApp[];
  setupChecklist: BlueprintChecklistItem[];
  workflows: {
    total: number;
    on: number;
    waitingForApp: number;
    off: number;
    runsToday: number;
    actionsToday: number;
  };
  quickActions: BlueprintQuickAction[];
  /** Optional so older servers without auto-setup still render. */
  aiAgent?: BlueprintAiAgent;
  aiPersonalized: boolean;
  revealPending: boolean;
  generatedAt: string;
}

export interface BlueprintAiAgent {
  persona: {
    name: string;
    role: string;
    intro: string;
    tone: string;
    languages: string[];
    doList: string[];
    dontList: string[];
  } | null;
  qualification: { hot: string[]; warm: string[]; cold: string[] } | null;
  offerIdeas: string[];
  playbookSource: string;
  followUpSchedule: Array<{ step: string; delay: string; purpose: string }>;
  dailyBriefing: { hourIst: number; label: string; status: string | null };
  businessProfile: {
    productsOrServices: string;
    priceRange: string | null;
    primaryGoal: string;
    primaryGoalLabel: string;
    brandTone: string;
    customerLanguages: string[];
    workingHours: string;
    paymentLine: string;
    defaultedFields: string[];
  };
}

export type AutopilotTier = 'AUTO' | 'APPROVAL' | 'INFO';
export type AutopilotActionType =
  | 'APPROVE'
  | 'DISMISS'
  | 'SNOOZE'
  | 'CALL'
  | 'OPEN_LEAD'
  | 'OPEN_SCREEN'
  | 'CHAT';
export type AutopilotCardStatus = 'NEW' | 'APPROVED' | 'DISMISSED' | 'SNOOZED' | 'DONE' | 'EXECUTED';

export interface AutopilotCardAction {
  id: string;
  label: string;
  type: AutopilotActionType;
  phone?: string;
  leadId?: string;
  screen?: string;
  prompt?: string;
}

export interface AutopilotCardData {
  suggestionId: string;
  kind: string;
  tier: AutopilotTier;
  title: string;
  body: string;
  actions: AutopilotCardAction[];
  pendingActionId: string | null;
  status: AutopilotCardStatus;
}

export interface AutopilotFeedItem extends Omit<AutopilotCardData, 'suggestionId'> {
  id: string;
  subjectId: string | null;
  createdAt: string;
}

export type AutopilotUserAction = 'APPROVE' | 'DISMISS' | 'SNOOZE' | 'DONE';

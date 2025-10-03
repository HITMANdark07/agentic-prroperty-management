// User and Authentication Types
export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export type UserRole = 'tenant' | 'contractor' | 'admin' | 'agent';

// Property Types
export interface Property {
  id: string;
  name: string;
  address: string;
  created_at: string;
  updated_at: string;
}

export interface Unit {
  id: string;
  property_id: string;
  label: string;
  ensuite: boolean;
  created_at: string;
  updated_at: string;
}

// Thread and Message Types
export interface Thread {
  id: string;
  property_id: string;
  scope: ThreadScope;
  created_at: string;
  updated_at: string;
}

export type ThreadScope = 'house' | 'room' | 'dm' | 'maintenance';

export interface Message {
  id: string;
  thread_id: string;
  sender_type: SenderType;
  sender_id?: string;
  body: string;
  json_struct?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export type SenderType = 'tenant' | 'admin' | 'contractor' | 'agent' | 'system';

// Issue and Job Types
export interface Issue {
  id: string;
  property_id: string;
  unit_id?: string;
  opened_by_person_id: string;
  category: IssueCategory;
  severity: IssueSeverity;
  status: IssueStatus;
  description: string;
  opened_at: string;
  resolved_at?: string;
  created_at: string;
  updated_at: string;
}

export type IssueCategory = 'plumbing' | 'electrical' | 'hvac' | 'appliance' | 'general';
export type IssueSeverity = 'low' | 'medium' | 'high' | 'emergency';
export type IssueStatus = 'open' | 'in_progress' | 'awaiting_parts' | 'resolved' | 'closed';

export interface Job {
  id: string;
  issue_id: string;
  contractor_id: string;
  slot_start: string;
  slot_end: string;
  status: JobStatus;
  evidence?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export type JobStatus = 'scheduled' | 'on_the_way' | 'on_site' | 'completed' | 'cancelled';

// Action Card Types
export interface ActionCard {
  type: 'agent_proposal';
  issue_id: string;
  summary: string;
  slots: TimeSlot[];
  contractor_suggestion: string;
  requires_approval: boolean;
  actions: ActionType[];
}

export interface TimeSlot {
  start: string;
  end: string;
}

export type ActionType = 'APPROVE' | 'EDIT' | 'DECLINE';

// Memory Types
export interface MemoryEpisode {
  id: string;
  entity_ref: {
    type: 'property' | 'unit' | 'issue' | 'job';
    id: string;
  };
  title: string;
  body: string;
  tags: string[];
  occurred_at: string;
  created_at: string;
}

// API Response Types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Form Types
export interface CreateIssueForm {
  description: string;
  category: IssueCategory;
  severity: IssueSeverity;
  unit_id?: string;
}

export interface UpdateJobStatusForm {
  status: JobStatus;
  evidence?: Record<string, unknown>;
}

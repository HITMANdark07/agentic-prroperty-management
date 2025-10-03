# Agentic Property Management System

A responsive web application that provides WhatsApp-style group chat functionality for property operations, where Tenants, Contractors, Property Admins, and an AI Agent collaborate within per-property threads to automate triage, scheduling, approvals, tracking, and resolution of maintenance issues.

## 🎯 Project Overview

This system transforms property management operations into conversational workflows, where an AI agent acts as an intelligent coordinator that:

- **Triages** tenant issues automatically
- **Proposes** solutions and schedules contractors
- **Requests** admin approvals when needed
- **Tracks** job progress and updates stakeholders
- **Resolves** issues and maintains historical context

### Core Features

- 🏠 **Property-specific threads** - Each property has its own conversation space
- 👥 **Role-based access** - Tenants, Contractors, Admins, and AI Agent with appropriate permissions
- 🤖 **Intelligent automation** - AI agent handles triage, scheduling, and status updates
- 📱 **Mobile-responsive** - WhatsApp-style UI that works on desktop and mobile
- 🔒 **Security-first** - Row-level security (RLS) ensures data isolation
- 💾 **Memory system** - AI agent learns from historical interactions
- ⚡ **Real-time updates** - Live chat with instant notifications

## ✨ Implemented Features

### 🔐 Authentication & Authorization
- **Supabase Auth Integration**: Email/password authentication with email verification
- **Role-Based Access Control (RBAC)**: Tenant, Contractor, Admin, and Agent roles
- **Row-Level Security (RLS)**: Database-level security policies
- **Protected Routes**: Automatic redirection based on authentication status

### 💬 Real-Time Chat System
- **WhatsApp-style Interface**: Familiar conversational UI
- **Real-Time Messaging**: Supabase Realtime for instant message delivery
- **File Attachments**: Image and document upload support
- **Message Types**: Text, system notifications, and agent action cards
- **Thread Management**: Per-property conversation threads

### 🤖 AI Agent System
- **LangGraph Workflows**: Sophisticated agent orchestration
- **Intent Classification**: Automatic issue categorization and severity assessment
- **Smart Proposals**: AI-generated contractor scheduling with time slots
- **Approval Workflows**: Human-in-the-loop decision making
- **Memory Integration**: Context-aware responses using conversation history

### 📱 Mobile-First Design
- **Responsive Layout**: Optimized for mobile and desktop
- **Touch-Friendly Interface**: Large tap targets and intuitive navigation
- **Mobile Chat Layout**: Dedicated mobile chat experience
- **Progressive Web App**: Installable on mobile devices

### 🏢 Admin Dashboard
- **Issue Management**: Create, track, and resolve property issues
- **Contractor Assignment**: Schedule and monitor contractor jobs
- **Real-Time Statistics**: Live dashboard with key metrics
- **Property Overview**: Comprehensive property management tools
- **Status Tracking**: Visual progress indicators for all operations

### 🔧 Technical Features
- **API Routes**: RESTful endpoints for all operations
- **Error Handling**: Comprehensive error boundaries and user feedback
- **Loading States**: Smooth loading indicators throughout the app
- **File Upload**: Secure file handling with Supabase Storage
- **Data Hooks**: Custom React hooks for data management
- **Type Safety**: Full TypeScript implementation

### 🛡️ Security & Reliability
- **Database Security**: RLS policies prevent unauthorized access
- **Input Validation**: Zod schema validation for all inputs
- **Error Boundaries**: Graceful error handling and recovery
- **Idempotency**: Safe retry mechanisms for all operations
- **Audit Logging**: Complete action tracking for compliance

## 🏗️ Architecture

### System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│   (Next.js)     │◄──►│   (API Routes)  │◄──►│   (Supabase)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Real-time     │    │   Agent         │    │   Memory        │
│   (Supabase)    │    │   (LangGraph)   │    │   (Graphiti)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Technology Stack

#### Frontend
- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI + Custom Chat Components
- **State Management**: React Context + Zustand
- **Real-time**: Supabase Realtime subscriptions

#### Backend
- **Runtime**: Next.js API Routes
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Real-time**: Supabase Realtime
- **File Storage**: Supabase Storage

#### AI & Automation
- **Agent Framework**: LangGraph
- **Memory System**: Graphiti (primary) / Supabase fallback
- **LLM Integration**: OpenAI GPT-4
- **Workflow Orchestration**: LangGraph StateGraph

#### DevOps & Infrastructure
- **Containerization**: Docker + Docker Compose
- **Environment**: Node.js 18+
- **Package Manager**: pnpm
- **Database Migrations**: Supabase CLI
- **Testing**: Jest + Playwright

## 🎨 Design Patterns

### 1. Event-Driven Architecture

The system uses domain events to maintain loose coupling between components:

```typescript
// Domain Events
interface DomainEvent {
  type: 'Message.Created' | 'Issue.Created' | 'Plan.Proposed' | 'Job.Scheduled';
  payload: any;
  timestamp: string;
  correlationId: string;
}
```

**Benefits**:
- Decoupled components
- Easy to add new event handlers
- Audit trail for all state changes
- Idempotency through event sourcing

### 2. CQRS (Command Query Responsibility Segregation)

Separate read and write models for better performance and scalability:

```typescript
// Commands (Write)
interface CreateIssueCommand {
  propertyId: string;
  tenantId: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'emergency';
}

// Queries (Read)
interface IssueQuery {
  propertyId?: string;
  status?: IssueStatus[];
  assignedTo?: string;
}
```

### 3. Repository Pattern

Abstract data access with repository interfaces:

```typescript
interface IssueRepository {
  create(command: CreateIssueCommand): Promise<Issue>;
  findById(id: string): Promise<Issue | null>;
  findByProperty(propertyId: string): Promise<Issue[]>;
  updateStatus(id: string, status: IssueStatus): Promise<void>;
}
```

### 4. Agent Pattern (LangGraph)

The AI agent follows a structured workflow pattern:

```typescript
// Agent Workflow
const agentWorkflow = new StateGraph({
  nodes: {
    classify: classifyMessage,
    retrieveContext: retrieveContext,
    plan: createPlan,
    propose: proposeAction,
    execute: executeAction,
    update: updateStatus
  },
  edges: [
    ['classify', 'retrieveContext'],
    ['retrieveContext', 'plan'],
    ['plan', 'propose'],
    ['propose', 'execute'],
    ['execute', 'update']
  ]
});
```

### 5. Memory Pattern

Episodic memory system for context-aware decisions:

```typescript
interface MemoryEpisode {
  id: string;
  entityRef: { type: 'property' | 'unit' | 'issue' | 'job'; id: string };
  title: string;
  body: string;
  tags: string[];
  occurredAt: string;
}

interface MemoryAdapter {
  write(episode: MemoryEpisode): Promise<string>;
  search(query: SearchQuery): Promise<MemoryEpisode[]>;
}
```

## 🔐 Security Patterns

### 1. Row-Level Security (RLS)

Every database table has RLS policies to enforce data isolation:

```sql
-- Example RLS Policy for Messages
CREATE POLICY "Users can only see messages in their property threads"
ON messages FOR SELECT
USING (
  thread_id IN (
    SELECT thread_id 
    FROM thread_participants 
    WHERE person_id = auth.uid()
  )
);
```

### 2. Role-Based Access Control (RBAC)

Four distinct roles with specific permissions:

- **Tenant**: Read/write in assigned property threads only
- **Contractor**: Read/write jobs assigned to them
- **Property Admin**: Full access to assigned properties
- **Agent**: System-level access with policy guardrails

### 3. Idempotency Pattern

All mutations use idempotency keys to prevent duplicates:

```typescript
interface IdempotentRequest {
  idempotencyKey: string; // Format: "action:entityId:timestamp"
  action: string;
  payload: any;
}
```

## 📊 Data Model

### Core Entities

```mermaid
erDiagram
    PEOPLE ||--o{ USERS : has
    PEOPLE ||--o{ ROLE_ASSIGNMENTS : assigned
    PROPERTIES ||--o{ UNITS : contains
    PROPERTIES ||--o{ THREADS : has
    THREADS ||--o{ MESSAGES : contains
    THREADS ||--o{ THREAD_PARTICIPANTS : has
    ISSUES ||--o{ JOBS : generates
    JOBS }o--|| CONTRACTORS : assigned_to
    MEMORY_EPISODES }o--|| ISSUES : references
```

### Key Tables

- **people**: User profiles and contact information
- **properties**: Property details and addresses
- **threads**: Conversation spaces per property
- **messages**: Chat messages with metadata
- **issues**: Maintenance requests and problems
- **jobs**: Contractor assignments and scheduling
- **memory_episodes**: AI agent's episodic memory

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- pnpm
- Docker & Docker Compose
- Supabase CLI
- OpenAI API key

### Quick Start

1. **Clone and setup**:
   ```bash
   git clone <repository-url>
   cd agentic-property-management
   pnpm install
   ```

2. **Environment setup**:
   ```bash
   cp .env.example .env.local
   # Fill in your Supabase and OpenAI credentials
   ```

3. **Database setup**:
   ```bash
   supabase start
   supabase db reset
   pnpm run seed
   ```

4. **Start development**:
   ```bash
   pnpm run dev
   ```

5. **Access the application**:
   - Frontend: http://localhost:3000
   - Supabase Dashboard: http://localhost:54323

### Demo Data

The seed script creates:
- 1 Property Admin
- 1 Contractor
- 2 Tenants
- 1 Property with sample issues
- Contractor availability calendar
- Sample conversation threads

## 🧪 Testing Strategy

### Test Types

1. **Unit Tests**: Individual component testing
2. **Integration Tests**: API endpoint testing
3. **E2E Tests**: Full user workflow testing
4. **RLS Tests**: Security policy verification

### Running Tests

```bash
# Unit tests
pnpm test

# Integration tests
pnpm test:integration

# E2E tests
pnpm test:e2e

# RLS security tests
pnpm test:rls
```

## 📱 User Experience

### Desktop Experience
- **Left Panel**: Property threads list with unread counts
- **Center Panel**: Chat interface with messages and action cards
- **Right Panel**: Property details drawer (admin only)

### Mobile Experience
- **Responsive Design**: Optimized for screens ≥400px width
- **Touch-Friendly**: Large tap targets and swipe gestures
- **Offline Support**: Basic offline message queuing

### Accessibility
- **Keyboard Navigation**: Full keyboard support
- **Screen Readers**: ARIA labels and semantic HTML
- **Color Contrast**: WCAG AA compliance
- **Focus Management**: Clear focus indicators

## 🔄 Agent Workflows

### Issue Triage Workflow

1. **Message Ingestion**: Tenant reports issue via chat
2. **Classification**: AI classifies intent and severity
3. **Context Retrieval**: Fetch relevant history and patterns
4. **Planning**: Determine appropriate response strategy
5. **Action Proposal**: Create action card with time slots
6. **Approval Flow**: Admin reviews and approves/declines
7. **Execution**: Schedule contractor and notify stakeholders
8. **Tracking**: Monitor progress and update status
9. **Resolution**: Mark complete and create memory episode

### Policy Guardrails

- **Approval Thresholds**: High-cost items require admin approval
- **Sensitive Content**: Legal notices require human review
- **Scope Enforcement**: Off-topic messages get professional redirection
- **Break Glass**: Emergency overrides are logged with justification

## 📈 Monitoring & Observability

### Logging Strategy

- **Structured Logging**: JSON format with correlation IDs
- **Log Levels**: DEBUG, INFO, WARN, ERROR
- **Context**: User ID, property ID, action type
- **Retention**: 30 days for debug, 1 year for errors

### Metrics

- **Response Time**: First agent response time
- **Issue Resolution**: Time from report to resolution
- **User Satisfaction**: Chat sentiment analysis
- **System Health**: API response times, error rates

## 🚀 Deployment

### Production Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   CDN           │    │   Load Balancer │    │   App Servers   │
│   (Vercel)      │◄──►│   (Vercel)      │◄──►│   (Vercel)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Database      │    │   Storage       │    │   Monitoring    │
│   (Supabase)    │    │   (Supabase)    │    │   (Vercel)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Environment Variables

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# OpenAI
OPENAI_API_KEY=

# App Configuration
NEXTAUTH_SECRET=
NEXTAUTH_URL=
```

## 🤝 Contributing

### Development Workflow

1. **Feature Branch**: Create branch from `main`
2. **Development**: Implement feature with tests
3. **Testing**: Run full test suite
4. **Review**: Submit PR for code review
5. **Merge**: Merge after approval

### Code Standards

- **TypeScript**: Strict mode enabled
- **ESLint**: Airbnb configuration
- **Prettier**: Consistent formatting
- **Conventional Commits**: Standardized commit messages
- **Test Coverage**: Minimum 80% coverage

## 📚 Documentation

- [Architecture Guide](./docs/ARCHITECTURE.md)
- [API Documentation](./docs/API.md)
- [Database Schema](./docs/DATABASE.md)
- [Agent Workflows](./docs/AGENT.md)
- [Deployment Guide](./docs/DEPLOYMENT.md)

## 🐛 Known Issues & Limitations

### Current Limitations

1. **Memory System**: Using Supabase fallback instead of Graphiti
2. **File Uploads**: Limited to images only
3. **Notifications**: Email notifications not implemented
4. **Analytics**: Basic metrics only
5. **Multi-tenancy**: Single organization support

### Future Enhancements

1. **Advanced AI**: Multi-modal AI with image analysis
2. **Predictive Maintenance**: ML-based issue prediction
3. **Integration APIs**: Third-party property management systems
4. **Mobile App**: Native iOS/Android applications
5. **Advanced Analytics**: Business intelligence dashboard

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Supabase** for the backend infrastructure
- **LangGraph** for agent orchestration
- **Next.js** for the React framework
- **Radix UI** for accessible components
- **Tailwind CSS** for styling utilities

---

**Built with ❤️ for modern property management**
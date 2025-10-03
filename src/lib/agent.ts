import { StateGraph, END } from '@langchain/langgraph';
import { BaseMessage, HumanMessage, AIMessage, SystemMessage } from '@langchain/core/messages';
import { ChatOpenAI } from '@langchain/openai';
import { createClient } from '@/lib/supabase';

// Agent state interface
interface AgentState {
  messages: BaseMessage[];
  currentIssue?: any;
  proposedSlots?: any[];
  contractorId?: string;
  requiresApproval?: boolean;
  nextAction?: string;
}

// Initialize the LLM
const llm = new ChatOpenAI({
  model: 'gpt-4',
  temperature: 0.1,
});

// Agent workflow nodes
async function analyzeMessage(state: AgentState): Promise<Partial<AgentState>> {
  const lastMessage = state.messages[state.messages.length - 1];
  
  if (lastMessage instanceof HumanMessage) {
    const content = lastMessage.content as string;
    
    // Simple intent classification
    if (content.toLowerCase().includes('tap') || content.toLowerCase().includes('leak')) {
      return {
        currentIssue: {
          category: 'plumbing',
          severity: 'high',
          description: content,
        },
        nextAction: 'create_issue',
      };
    } else if (content.toLowerCase().includes('light') || content.toLowerCase().includes('switch')) {
      return {
        currentIssue: {
          category: 'electrical',
          severity: 'medium',
          description: content,
        },
        nextAction: 'create_issue',
      };
    } else if (content.toLowerCase().includes('approve') || content.toLowerCase().includes('yes')) {
      return {
        nextAction: 'approve_proposal',
      };
    } else if (content.toLowerCase().includes('decline') || content.toLowerCase().includes('no')) {
      return {
        nextAction: 'decline_proposal',
      };
    }
  }
  
  return { nextAction: 'respond_general' };
}

async function createIssue(state: AgentState): Promise<Partial<AgentState>> {
  if (!state.currentIssue) return {};
  
  const supabase = createClient();
  
  // Create issue in database
  const { data: issue, error } = await supabase
    .from('issues')
    .insert({
      property_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', // Default property for demo
      category: state.currentIssue.category,
      severity: state.currentIssue.severity,
      description: state.currentIssue.description,
      status: 'open',
      opened_by_person_id: '33333333-3333-3333-3333-333333333333', // Demo tenant
    })
    .select()
    .single();
    
  if (error) {
    console.error('Error creating issue:', error);
    return {};
  }
  
  return {
    currentIssue: issue,
    nextAction: 'propose_solution',
  };
}

async function proposeSolution(state: AgentState): Promise<Partial<AgentState>> {
  if (!state.currentIssue) return {};
  
  // Generate available time slots (mock data for demo)
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  const slots = [
    {
      start: new Date(tomorrow.setHours(9, 0, 0, 0)).toISOString(),
      end: new Date(tomorrow.setHours(11, 0, 0, 0)).toISOString(),
    },
    {
      start: new Date(tomorrow.setHours(12, 0, 0, 0)).toISOString(),
      end: new Date(tomorrow.setHours(14, 0, 0, 0)).toISOString(),
    },
  ];
  
  const proposal = {
    type: 'agent_proposal',
    issue_id: state.currentIssue.id,
    summary: `I've analyzed your ${state.currentIssue.category} issue. Here are available time slots for a contractor visit:`,
    slots,
    contractor_suggestion: 'Mike Contractor',
    requires_approval: true,
    actions: ['APPROVE', 'EDIT', 'DECLINE'],
  };
  
  const response = new AIMessage(
    `I understand you have a ${state.currentIssue.category} issue. Let me propose some available time slots for a contractor visit.`,
    {
      json_struct: proposal,
    }
  );
  
  return {
    proposedSlots: slots,
    contractorId: '22222222-2222-2222-2222-222222222222', // Demo contractor
    requiresApproval: true,
    messages: [...state.messages, response],
    nextAction: 'wait_for_approval',
  };
}

async function approveProposal(state: AgentState): Promise<Partial<AgentState>> {
  if (!state.currentIssue || !state.proposedSlots || !state.contractorId) return {};
  
  const supabase = createClient();
  
  // Create job
  const { data: job, error } = await supabase
    .from('jobs')
    .insert({
      issue_id: state.currentIssue.id,
      contractor_id: state.contractorId,
      slot_start: state.proposedSlots[0].start,
      slot_end: state.proposedSlots[0].end,
      status: 'scheduled',
    })
    .select()
    .single();
    
  if (error) {
    console.error('Error creating job:', error);
    return {};
  }
  
  const response = new AIMessage(
    `Great! I've scheduled a contractor visit for ${new Date(state.proposedSlots[0].start).toLocaleDateString()} between ${new Date(state.proposedSlots[0].start).toLocaleTimeString()} and ${new Date(state.proposedSlots[0].end).toLocaleTimeString()}. The contractor will contact you directly.`,
    {
      json_struct: {
        type: 'job_scheduled',
        job_id: job.id,
        contractor: 'Mike Contractor',
        slot: state.proposedSlots[0],
      },
    }
  );
  
  return {
    messages: [...state.messages, response],
    nextAction: 'end',
  };
}

async function declineProposal(state: AgentState): Promise<Partial<AgentState>> {
  const response = new AIMessage(
    'I understand you\'d like to decline this proposal. Please let me know if you\'d like me to suggest alternative time slots or if you have any other preferences.',
  );
  
  return {
    messages: [...state.messages, response],
    nextAction: 'end',
  };
}

async function respondGeneral(state: AgentState): Promise<Partial<AgentState>> {
  const lastMessage = state.messages[state.messages.length - 1];
  
  const response = await llm.invoke([
    new SystemMessage('You are a helpful property management AI assistant. Respond professionally and helpfully to tenant inquiries.'),
    lastMessage,
  ]);
  
  return {
    messages: [...state.messages, response],
    nextAction: 'end',
  };
}

// Create the workflow graph
export function createAgentWorkflow() {
  const workflow = new StateGraph<AgentState>({
    channels: {
      messages: {
        value: (x: BaseMessage[], y: BaseMessage[]) => x.concat(y),
        default: () => [],
      },
      currentIssue: {
        value: (x: any, y: any) => y ?? x,
        default: () => undefined,
      },
      proposedSlots: {
        value: (x: any[], y: any[]) => y ?? x,
        default: () => undefined,
      },
      contractorId: {
        value: (x: string, y: string) => y ?? x,
        default: () => undefined,
      },
      requiresApproval: {
        value: (x: boolean, y: boolean) => y ?? x,
        default: () => false,
      },
      nextAction: {
        value: (x: string, y: string) => y ?? x,
        default: () => 'end',
      },
    },
  });

  // Add nodes
  workflow.addNode('analyze', analyzeMessage);
  workflow.addNode('create_issue', createIssue);
  workflow.addNode('propose_solution', proposeSolution);
  workflow.addNode('approve_proposal', approveProposal);
  workflow.addNode('decline_proposal', declineProposal);
  workflow.addNode('respond_general', respondGeneral);

  // Add edges
  workflow.addEdge('analyze', 'create_issue');
  workflow.addEdge('analyze', 'approve_proposal');
  workflow.addEdge('analyze', 'decline_proposal');
  workflow.addEdge('analyze', 'respond_general');
  workflow.addEdge('create_issue', 'propose_solution');
  workflow.addEdge('propose_solution', END);
  workflow.addEdge('approve_proposal', END);
  workflow.addEdge('decline_proposal', END);
  workflow.addEdge('respond_general', END);

  // Set entry point
  workflow.setEntryPoint('analyze');

  return workflow.compile();
}

// Agent service for handling messages
export class AgentService {
  private workflow = createAgentWorkflow();

  async processMessage(message: string, threadId: string): Promise<any> {
    const initialState: AgentState = {
      messages: [new HumanMessage(message)],
    };

    try {
      const result = await this.workflow.invoke(initialState);
      
      // Get the last AI message
      const lastMessage = result.messages[result.messages.length - 1];
      
      if (lastMessage instanceof AIMessage) {
        // Save the agent's response to the database
        const supabase = createClient();
        await supabase
          .from('messages')
          .insert({
            thread_id: threadId,
            sender_type: 'agent',
            sender_id: '55555555-5555-5555-5555-555555555555', // Demo agent ID
            body: lastMessage.content as string,
            json_struct: lastMessage.additional_kwargs?.json_struct,
          });
      }
      
      return result;
    } catch (error) {
      console.error('Agent workflow error:', error);
      throw error;
    }
  }
}

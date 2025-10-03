import * as React from 'react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Message, SenderType } from '@/types';
import { formatDateTime } from '@/lib/utils';

interface MessageBubbleProps {
  message: Message;
  senderName?: string;
  senderAvatar?: string;
  isOwn?: boolean;
  className?: string;
}

const getSenderColor = (senderType: SenderType) => {
  switch (senderType) {
    case 'tenant':
      return 'bg-blue-500';
    case 'admin':
      return 'bg-green-500';
    case 'contractor':
      return 'bg-orange-500';
    case 'agent':
      return 'bg-purple-500';
    case 'system':
      return 'bg-gray-500';
    default:
      return 'bg-gray-500';
  }
};

const getSenderInitials = (senderType: SenderType, senderName?: string) => {
  if (senderName) {
    return senderName.split(' ').map(n => n[0]).join('').toUpperCase();
  }
  
  switch (senderType) {
    case 'tenant':
      return 'T';
    case 'admin':
      return 'A';
    case 'contractor':
      return 'C';
    case 'agent':
      return 'AI';
    case 'system':
      return 'S';
    default:
      return '?';
  }
};

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  senderName,
  senderAvatar,
  isOwn = false,
  className,
}) => {
  const isAgent = message.sender_type === 'agent' || message.sender_type === 'system';
  
  return (
    <div className={cn(
      'flex gap-2 mb-4',
      isOwn ? 'flex-row-reverse' : 'flex-row',
      className
    )}>
      {!isOwn && (
        <Avatar className="h-8 w-8">
          {senderAvatar && <AvatarImage src={senderAvatar} alt={senderName} />}
          <AvatarFallback className={cn('text-white text-xs', getSenderColor(message.sender_type))}>
            {getSenderInitials(message.sender_type, senderName)}
          </AvatarFallback>
        </Avatar>
      )}
      
      <div className={cn(
        'flex flex-col max-w-[70%]',
        isOwn ? 'items-end' : 'items-start'
      )}>
        {!isOwn && senderName && (
          <span className="text-xs text-muted-foreground mb-1 px-2">
            {senderName}
          </span>
        )}
        
        <div className={cn(
          'rounded-2xl px-4 py-2 break-words',
          isOwn 
            ? 'bg-primary text-primary-foreground' 
            : isAgent 
              ? 'bg-muted border' 
              : 'bg-secondary',
          className
        )}>
          <p className="text-sm">{message.body}</p>
          
          {message.json_struct && (
            <div className="mt-2">
              {/* Render action cards or other structured content */}
              {message.json_struct.type === 'agent_proposal' && (
                <ActionCard data={message.json_struct as ActionCardProps['data']} />
              )}
            </div>
          )}
        </div>
        
        <span className="text-xs text-muted-foreground mt-1 px-2">
          {formatDateTime(message.created_at)}
        </span>
      </div>
    </div>
  );
};

interface ActionCardProps {
  data: {
    type: 'agent_proposal';
    issue_id: string;
    summary: string;
    slots: Array<{ start: string; end: string }>;
    contractor_suggestion: string;
    requires_approval: boolean;
    actions: string[];
  };
}

const ActionCard: React.FC<ActionCardProps> = ({ data }) => {
  return (
    <Card className="mt-2 border-l-4 border-l-blue-500">
      <CardContent className="p-4">
        <h4 className="font-semibold text-sm mb-2">🤖 Agent Proposal</h4>
        <p className="text-sm text-muted-foreground mb-3">{data.summary}</p>
        
        <div className="space-y-2">
          <div>
            <span className="text-xs font-medium">Contractor:</span>
            <p className="text-sm">{data.contractor_suggestion}</p>
          </div>
          
          <div>
            <span className="text-xs font-medium">Available Slots:</span>
            <div className="space-y-1 mt-1">
              {data.slots.map((slot, index) => (
                <div key={index} className="text-sm bg-muted px-2 py-1 rounded">
                  {formatDateTime(slot.start)} - {formatDateTime(slot.end)}
                </div>
              ))}
            </div>
          </div>
          
          {data.requires_approval && (
            <div className="flex gap-2 mt-3">
              {data.actions.map((action) => (
                <Button
                  key={action}
                  size="sm"
                  variant={action === 'APPROVE' ? 'default' : action === 'DECLINE' ? 'destructive' : 'outline'}
                  className="text-xs"
                >
                  {action}
                </Button>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

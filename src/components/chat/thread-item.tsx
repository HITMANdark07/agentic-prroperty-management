import * as React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Thread } from '@/types';
import { formatDateTime } from '@/lib/utils';

interface ThreadItemProps {
  thread: Thread & {
    property: { name: string };
    lastMessage?: {
      body: string;
      sender_type: string;
      created_at: string;
    };
    unreadCount?: number;
  };
  isActive?: boolean;
  onClick?: () => void;
  className?: string;
}

export const ThreadItem: React.FC<ThreadItemProps> = ({
  thread,
  isActive = false,
  onClick,
  className,
}) => {
  const getScopeIcon = (scope: string) => {
    switch (scope) {
      case 'house':
        return '🏠';
      case 'room':
        return '🚪';
      case 'dm':
        return '💬';
      case 'maintenance':
        return '🔧';
      default:
        return '💬';
    }
  };

  const getScopeLabel = (scope: string) => {
    switch (scope) {
      case 'house':
        return 'Property';
      case 'room':
        return 'Room';
      case 'dm':
        return 'Direct';
      case 'maintenance':
        return 'Maintenance';
      default:
        return 'Chat';
    }
  };

  return (
    <Card
      className={cn(
        'cursor-pointer transition-colors hover:bg-accent',
        isActive && 'bg-accent border-primary',
        className
      )}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-lg">
              {getScopeIcon(thread.scope)}
            </div>
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-semibold text-sm truncate">
                {thread.property.name}
              </h3>
              {thread.unreadCount && thread.unreadCount > 0 && (
                <span className="bg-primary text-primary-foreground text-xs rounded-full px-2 py-1 min-w-[20px] text-center">
                  {thread.unreadCount}
                </span>
              )}
            </div>
            
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-muted-foreground">
                {getScopeLabel(thread.scope)}
              </span>
              <span className="text-xs text-muted-foreground">•</span>
              <span className="text-xs text-muted-foreground">
                {formatDateTime(thread.updated_at)}
              </span>
            </div>
            
            {thread.lastMessage && (
              <p className="text-sm text-muted-foreground truncate">
                <span className="font-medium">
                  {thread.lastMessage.sender_type === 'tenant' ? 'Tenant' :
                   thread.lastMessage.sender_type === 'admin' ? 'Admin' :
                   thread.lastMessage.sender_type === 'contractor' ? 'Contractor' :
                   thread.lastMessage.sender_type === 'agent' ? 'AI Agent' : 'System'}:
                </span>{' '}
                {thread.lastMessage.body}
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

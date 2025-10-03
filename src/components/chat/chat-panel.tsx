import * as React from 'react';
import { cn } from '@/lib/utils';
import { MessageBubble } from '@/components/chat/message-bubble';
import { MessageComposer } from '@/components/chat/message-composer';
import { ScrollArea } from '@radix-ui/react-scroll-area';
import { Message, Thread } from '@/types';

interface ChatPanelProps {
  thread: (Thread & { property?: { name: string } }) | null;
  messages: Message[];
  onSendMessage: (message: string) => void;
  onSendFile?: (file: File) => void;
  currentUserId?: string;
  className?: string;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  thread,
  messages,
  onSendMessage,
  onSendFile,
  currentUserId,
  className,
}) => {
  const scrollAreaRef = React.useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  React.useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  if (!thread) {
    return (
      <div className={cn('flex items-center justify-center h-full', className)}>
        <div className="text-center">
          <div className="text-6xl mb-4">💬</div>
          <h3 className="text-lg font-semibold mb-2">Select a conversation</h3>
          <p className="text-muted-foreground">
            Choose a property thread from the sidebar to start chatting
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col h-full', className)}>
      {/* Chat Header */}
      <div className="border-b p-4">
        <h2 className="text-lg font-semibold">{thread.property?.name || 'Chat'}</h2>
        <p className="text-sm text-muted-foreground">
          {thread.scope === 'house' ? 'Property Chat' :
           thread.scope === 'room' ? 'Room Chat' :
           thread.scope === 'dm' ? 'Direct Message' :
           thread.scope === 'maintenance' ? 'Maintenance Chat' : 'Chat'}
        </p>
      </div>

      {/* Messages Area */}
      <ScrollArea className="flex-1 p-4">
        <div ref={scrollAreaRef} className="space-y-4">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full min-h-[200px]">
              <div className="text-center">
                <div className="text-4xl mb-2">👋</div>
                <p className="text-muted-foreground">No messages yet</p>
                <p className="text-sm text-muted-foreground">
                  Start the conversation by sending a message below
                </p>
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                senderName={
                  message.sender_type === 'tenant' ? 'Tenant' :
                  message.sender_type === 'admin' ? 'Admin' :
                  message.sender_type === 'contractor' ? 'Contractor' :
                  message.sender_type === 'agent' ? 'AI Agent' : 'System'
                }
                isOwn={message.sender_id === currentUserId}
              />
            ))
          )}
        </div>
      </ScrollArea>

      {/* Message Composer */}
      <MessageComposer
        onSendMessage={onSendMessage}
        onSendFile={onSendFile}
        placeholder={`Message ${thread.property?.name || 'this thread'}...`}
      />
    </div>
  );
};

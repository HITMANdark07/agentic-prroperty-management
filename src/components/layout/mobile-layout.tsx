'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
  Menu, 
  X, 
  MessageSquare, 
  Settings, 
  Users,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface MobileLayoutProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
  header?: React.ReactNode;
  className?: string;
}

export function MobileLayout({ 
  children, 
  sidebar, 
  header,
  className 
}: MobileLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentView, setCurrentView] = useState<'chat' | 'admin'>('chat');

  return (
    <div className={cn('flex h-screen bg-background', className)}>
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="fixed left-0 top-0 h-full w-80 bg-background border-r">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-semibold">Navigation</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="p-4">
              {sidebar}
            </div>
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:w-80 lg:flex-col lg:border-r">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Property Management</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {sidebar}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center justify-between p-4 border-b bg-background">
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>
            <h1 className="text-lg font-semibold">Property Chat</h1>
          </div>
          <div className="flex items-center space-x-1">
            <Button
              variant={currentView === 'chat' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setCurrentView('chat')}
            >
              <MessageSquare className="h-4 w-4" />
            </Button>
            <Button
              variant={currentView === 'admin' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setCurrentView('admin')}
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Desktop Header */}
        {header && (
          <div className="hidden lg:block border-b bg-background">
            {header}
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );
}

interface MobileChatLayoutProps {
  threads: any[];
  selectedThread: any;
  onThreadSelect: (thread: any) => void;
  messages: any[];
  onSendMessage: (message: string, attachments?: string[]) => void;
  onSendFile?: (file: File) => void;
  currentUserId?: string;
  loading?: boolean;
}

export function MobileChatLayout({
  threads,
  selectedThread,
  onThreadSelect,
  messages,
  onSendMessage,
  onSendFile,
  currentUserId,
  loading = false,
}: MobileChatLayoutProps) {
  const [showThreads, setShowThreads] = useState(false);

  return (
    <div className="flex h-full">
      {/* Mobile Threads List */}
      {showThreads && (
        <div className="w-full lg:w-80 border-r bg-background">
          <div className="flex items-center justify-between p-4 border-b">
            <h3 className="font-semibold">Threads</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowThreads(false)}
              className="lg:hidden"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="overflow-y-auto">
            {threads.map((thread) => (
              <div
                key={thread.id}
                onClick={() => {
                  onThreadSelect(thread);
                  setShowThreads(false);
                }}
                className={cn(
                  'p-4 border-b cursor-pointer hover:bg-muted/50',
                  selectedThread?.id === thread.id && 'bg-muted'
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium truncate">
                      {thread.properties?.name || 'Unknown Property'}
                    </h4>
                    <p className="text-sm text-muted-foreground truncate">
                      {thread.lastMessage?.body || 'No messages'}
                    </p>
                  </div>
                  {thread.unreadCount > 0 && (
                    <div className="ml-2 flex-shrink-0">
                      <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-medium text-white bg-primary rounded-full">
                        {thread.unreadCount}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat Header */}
        <div className="flex items-center justify-between p-4 border-b bg-background">
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowThreads(true)}
              className="lg:hidden"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div>
              <h3 className="font-semibold">
                {selectedThread?.properties?.name || 'Select a Thread'}
              </h3>
              <p className="text-sm text-muted-foreground">
                {selectedThread?.scope || ''}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowThreads(!showThreads)}
            className="hidden lg:flex"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'flex',
                  message.sender_id === currentUserId ? 'justify-end' : 'justify-start'
                )}
              >
                <div
                  className={cn(
                    'max-w-[80%] rounded-lg px-4 py-2',
                    message.sender_id === currentUserId
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  )}
                >
                  <p className="text-sm">{message.body}</p>
                  <p className="text-xs opacity-70 mt-1">
                    {message.people?.name || 'System'} • {new Date(message.created_at).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Message Input */}
        <div className="border-t bg-background p-4">
          <div className="flex items-center space-x-2">
            <input
              type="text"
              placeholder="Type a message..."
              className="flex-1 p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  const input = e.target as HTMLInputElement;
                  if (input.value.trim()) {
                    onSendMessage(input.value.trim());
                    input.value = '';
                  }
                }
              }}
            />
            <Button size="sm">
              <MessageSquare className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

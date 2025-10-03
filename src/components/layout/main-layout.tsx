import * as React from 'react';
import { cn } from '@/lib/utils';
import { ThreadItem } from '@/components/chat/thread-item';
import { ChatPanel } from '@/components/chat/chat-panel';
import { AdminDashboard } from '@/components/admin/admin-dashboard';
import { MobileLayout, MobileChatLayout } from '@/components/layout/mobile-layout';
import { ErrorBoundary, LoadingState, ErrorAlert } from '@/components/ui/error-handling';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@radix-ui/react-scroll-area';
import { Settings, Plus, Search, MessageSquare, Building2 } from 'lucide-react';
import { Thread, Message } from '@/types';
import { useAuth } from '@/contexts/auth-context';

interface MainLayoutProps {
  threads: (Thread & {
    property: { name: string };
    lastMessage?: {
      body: string;
      sender_type: string;
      created_at: string;
    };
    unreadCount?: number;
  })[];
  selectedThread: (Thread & { property?: { name: string } }) | null;
  messages: Message[];
  onThreadSelect: (thread: Thread) => void;
  onSendMessage: (message: string, attachments?: string[]) => void;
  onSendFile?: (file: File) => void;
  currentUserId?: string;
  loading?: boolean;
  className?: string;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  threads,
  selectedThread,
  messages,
  onThreadSelect,
  onSendMessage,
  onSendFile,
  currentUserId,
  loading = false,
  className,
}) => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [currentView, setCurrentView] = React.useState<'chat' | 'admin'>('chat');

  const filteredThreads = threads.filter(thread =>
    thread.property.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Mobile layout for smaller screens
  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
    return (
      <ErrorBoundary>
        <MobileLayout
          sidebar={
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Button
                  variant={currentView === 'chat' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setCurrentView('chat')}
                  className="flex-1"
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Chat
                </Button>
                {user?.role === 'admin' && (
                  <Button
                    variant={currentView === 'admin' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setCurrentView('admin')}
                    className="flex-1"
                  >
                    <Building2 className="h-4 w-4 mr-2" />
                    Admin
                  </Button>
                )}
              </div>
              
              {currentView === 'chat' && (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search properties..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    {filteredThreads.map((thread) => (
                      <ThreadItem
                        key={thread.id}
                        thread={thread}
                        isActive={selectedThread?.id === thread.id}
                        onClick={() => onThreadSelect(thread)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          }
          header={
            <div className="flex items-center justify-between p-4">
              <h1 className="text-xl font-bold">
                {currentView === 'chat' ? 'Property Chat' : 'Admin Dashboard'}
              </h1>
              <div className="flex items-center space-x-2">
                <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">
                  {user?.name?.charAt(0) || 'U'}
                </div>
              </div>
            </div>
          }
        >
          {currentView === 'chat' ? (
            <MobileChatLayout
              threads={threads}
              selectedThread={selectedThread}
              onThreadSelect={onThreadSelect}
              messages={messages}
              onSendMessage={(message) => onSendMessage(message)}
              onSendFile={onSendFile}
              currentUserId={currentUserId}
              loading={loading}
            />
          ) : (
            <div className="p-4">
              <AdminDashboard />
            </div>
          )}
        </MobileLayout>
      </ErrorBoundary>
    );
  }

  // Desktop layout
  return (
    <ErrorBoundary>
      <div className={cn('flex h-screen bg-background', className)}>
        {/* Sidebar - Threads List */}
        <div className="w-80 border-r bg-muted/30 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-xl font-bold">Property Chat</h1>
              <div className="flex gap-2">
                <Button variant="ghost" size="icon">
                  <Plus className="h-4 w-4" />
                </Button>
                {user?.role === 'admin' && (
                  <Button 
                    variant={currentView === 'admin' ? 'default' : 'ghost'} 
                    size="icon"
                    onClick={() => setCurrentView(currentView === 'admin' ? 'chat' : 'admin')}
                  >
                    <Building2 className="h-4 w-4" />
                  </Button>
                )}
                <Button variant="ghost" size="icon">
                  <Settings className="h-4 w-4" />
                </Button>
              </div>
            </div>
          
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search properties..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </div>

          {/* Threads List */}
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-2">
              {filteredThreads.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-2">🏠</div>
                  <p className="text-muted-foreground">No properties found</p>
                  <p className="text-sm text-muted-foreground">
                    {searchQuery ? 'Try a different search term' : 'Contact your admin to get access'}
                  </p>
                </div>
              ) : (
                filteredThreads.map((thread) => (
                  <ThreadItem
                    key={thread.id}
                    thread={thread}
                    isActive={selectedThread?.id === thread.id}
                    onClick={() => onThreadSelect(thread)}
                  />
                ))
              )}
            </div>
          </ScrollArea>

          {/* User Info */}
          <div className="p-4 border-t">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">
                {user?.name?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user?.name || 'Current User'}</p>
                <p className="text-xs text-muted-foreground">Online</p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col">
          {currentView === 'chat' ? (
            <ChatPanel
              thread={selectedThread}
              messages={messages}
              onSendMessage={(message) => onSendMessage(message)}
              onSendFile={onSendFile}
              currentUserId={currentUserId}
            />
          ) : (
            <div className="p-6">
              <AdminDashboard />
            </div>
          )}
        </div>

        {/* Right Sidebar - Property Details (Admin Only) */}
        {user?.role === 'admin' && (
          <div className="w-80 border-l bg-muted/30">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-lg">Property Details</CardTitle>
              </CardHeader>
              <CardContent>
                {selectedThread ? (
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold">{selectedThread.property?.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {selectedThread.scope === 'house' ? 'Property Chat' :
                         selectedThread.scope === 'room' ? 'Room Chat' :
                         selectedThread.scope === 'dm' ? 'Direct Message' :
                         selectedThread.scope === 'maintenance' ? 'Maintenance Chat' : 'Chat'}
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Open Issues</h4>
                      <div className="space-y-2">
                        <div className="p-2 bg-yellow-50 border border-yellow-200 rounded text-sm">
                          <div className="font-medium">High Priority</div>
                          <div className="text-muted-foreground">Kitchen tap leak</div>
                        </div>
                        <div className="p-2 bg-blue-50 border border-blue-200 rounded text-sm">
                          <div className="font-medium">Medium Priority</div>
                          <div className="text-muted-foreground">Light switch issue</div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Contractor Availability</h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span>Mike Contractor</span>
                          <span className="text-green-600">Available</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Sarah Electrician</span>
                          <span className="text-yellow-600">Busy</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="text-4xl mb-2">📋</div>
                    <p className="text-muted-foreground">Select a property</p>
                    <p className="text-sm text-muted-foreground">
                      Property details and management tools will appear here
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
};

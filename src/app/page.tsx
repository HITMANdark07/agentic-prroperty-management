'use client';

import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/main-layout';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { useThreads, useMessages } from '@/hooks/useData';
import { useRealtimeMessages } from '@/hooks/useRealtime';
import { useAuth } from '@/contexts/auth-context';

function HomePage() {
  const { user } = useAuth();
  const { threads, loading: threadsLoading, error: threadsError } = useThreads();
  const [selectedThread, setSelectedThread] = useState<any>(null);
  const { messages, loading: messagesLoading, sendMessage } = useMessages(selectedThread?.id);

  // Real-time message updates
  useRealtimeMessages(selectedThread?.id, (newMessage) => {
    // The useMessages hook will automatically update via the real-time subscription
  });

  // Set first thread as selected when threads load
  useEffect(() => {
    if (threads.length > 0 && !selectedThread) {
      setSelectedThread(threads[0]);
    }
  }, [threads, selectedThread]);

  const handleSendMessage = async (message: string, attachments?: string[]) => {
    if (!selectedThread || !user) return;

    try {
      await sendMessage(message, user?.role || 'tenant', {
        attachments,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleSendFile = async (file: File) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('bucket', 'uploads');

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const data = await response.json();
      
      // Send a message with the file attachment
      await handleSendMessage(`📎 ${file.name}`, [data.file.url]);
    } catch (error) {
      console.error('File upload error:', error);
    }
  };

  if (threadsLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (threadsError) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-lg font-semibold text-destructive">Error Loading Threads</h2>
          <p className="text-muted-foreground">{threadsError}</p>
        </div>
      </div>
    );
  }

  return (
    <MainLayout
      threads={threads}
      selectedThread={selectedThread}
      onThreadSelect={setSelectedThread}
      messages={messages}
      onSendMessage={handleSendMessage}
      onSendFile={handleSendFile}
      currentUserId={user?.id}
    />
  );
}

export default function Home() {
  return (
    <ProtectedRoute>
      <HomePage />
    </ProtectedRoute>
  );
}

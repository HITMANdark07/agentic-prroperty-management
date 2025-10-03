'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthForm } from '@/components/auth/auth-form';
import { useAuth } from '@/contexts/auth-context';

export default function AuthPage() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.push('/');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return null; // Will redirect
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">🏠</div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Property Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Connect with your property community
          </p>
        </div>
        
        <AuthForm
          mode={mode}
          onModeChange={setMode}
          onSuccess={() => router.push('/')}
        />
        
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Demo accounts available:
          </p>
          <div className="mt-2 space-y-1 text-xs text-gray-500 dark:text-gray-500">
            <p>Admin: admin@example.com</p>
            <p>Contractor: contractor@example.com</p>
            <p>Tenant: tenant1@example.com</p>
          </div>
        </div>
      </div>
    </div>
  );
}

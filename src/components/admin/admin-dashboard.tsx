'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useIssues, useJobs } from '@/hooks/useData';
import { useAuth } from '@/contexts/auth-context';
import { 
  Building2, 
  AlertTriangle, 
  Clock, 
  CheckCircle, 
  Users, 
  Calendar,
  Plus,
  Filter
} from 'lucide-react';

interface AdminDashboardProps {
  propertyId?: string;
}

export function AdminDashboard({ propertyId }: AdminDashboardProps) {
  const { profile } = useAuth();
  const { issues, loading: issuesLoading, createIssue, updateIssue } = useIssues(propertyId);
  const { jobs, loading: jobsLoading, updateJob } = useJobs();
  const [showCreateIssue, setShowCreateIssue] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Filter issues by status
  const filteredIssues = issues.filter(issue => 
    filterStatus === 'all' || issue.status === filterStatus
  );

  // Statistics
  const stats = {
    totalIssues: issues.length,
    openIssues: issues.filter(i => i.status === 'open').length,
    inProgress: issues.filter(i => i.status === 'in_progress').length,
    resolved: issues.filter(i => i.status === 'resolved').length,
    totalJobs: jobs.length,
    scheduledJobs: jobs.filter(j => j.status === 'scheduled').length,
    completedJobs: jobs.filter(j => j.status === 'completed').length,
  };

  const handleCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    
    try {
      await createIssue({
        property_id: propertyId || 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        category: formData.get('category') as string,
        severity: formData.get('severity') as string,
        description: formData.get('description') as string,
      });
      setShowCreateIssue(false);
    } catch (error) {
      console.error('Failed to create issue:', error);
    }
  };

  const handleUpdateIssueStatus = async (issueId: string, status: string) => {
    try {
      await updateIssue(issueId, { status });
    } catch (error) {
      console.error('Failed to update issue:', error);
    }
  };

  const handleUpdateJobStatus = async (jobId: string, status: string) => {
    try {
      await updateJob(jobId, { status });
    } catch (error) {
      console.error('Failed to update job:', error);
    }
  };

  if (profile?.role !== 'admin') {
    return (
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          You don't have permission to access the admin dashboard.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">
            Manage properties, issues, and contractor assignments
          </p>
        </div>
        <Button onClick={() => setShowCreateIssue(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Issue
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Issues</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalIssues}</div>
            <p className="text-xs text-muted-foreground">
              {stats.openIssues} open, {stats.resolved} resolved
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Issues</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.openIssues}</div>
            <p className="text-xs text-muted-foreground">
              Requiring attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Scheduled Jobs</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.scheduledJobs}</div>
            <p className="text-xs text-muted-foreground">
              {stats.completedJobs} completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Contractors</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3</div>
            <p className="text-xs text-muted-foreground">
              Active contractors
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Create Issue Form */}
      {showCreateIssue && (
        <Card>
          <CardHeader>
            <CardTitle>Create New Issue</CardTitle>
            <CardDescription>
              Manually create an issue for tracking and resolution
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateIssue} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="category">Category</Label>
                  <select
                    id="category"
                    name="category"
                    className="w-full p-2 border rounded-md"
                    required
                  >
                    <option value="">Select category</option>
                    <option value="plumbing">Plumbing</option>
                    <option value="electrical">Electrical</option>
                    <option value="hvac">HVAC</option>
                    <option value="appliance">Appliance</option>
                    <option value="general">General</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="severity">Severity</Label>
                  <select
                    id="severity"
                    name="severity"
                    className="w-full p-2 border rounded-md"
                    required
                  >
                    <option value="">Select severity</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="emergency">Emergency</option>
                  </select>
                </div>
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <textarea
                  id="description"
                  name="description"
                  className="w-full p-2 border rounded-md"
                  rows={3}
                  required
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateIssue(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Create Issue</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Issues List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Issues</CardTitle>
              <CardDescription>
                Track and manage property maintenance issues
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="p-1 border rounded"
              >
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {issuesLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium">{issue.description}</span>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        issue.severity === 'emergency' ? 'bg-red-100 text-red-800' :
                        issue.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                        issue.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {issue.severity}
                      </span>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        issue.status === 'open' ? 'bg-blue-100 text-blue-800' :
                        issue.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {issue.status}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {issue.properties?.name} • {issue.category} • 
                      Opened by {issue.people?.name} • 
                      {new Date(issue.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {issue.status === 'open' && (
                      <Button
                        size="sm"
                        onClick={() => handleUpdateIssueStatus(issue.id, 'in_progress')}
                      >
                        Start Work
                      </Button>
                    )}
                    {issue.status === 'in_progress' && (
                      <Button
                        size="sm"
                        onClick={() => handleUpdateIssueStatus(issue.id, 'resolved')}
                      >
                        Mark Resolved
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {filteredIssues.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No issues found
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Jobs List */}
      <Card>
        <CardHeader>
          <CardTitle>Contractor Jobs</CardTitle>
          <CardDescription>
            Monitor contractor assignments and progress
          </CardDescription>
        </CardHeader>
        <CardContent>
          {jobsLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="space-y-4">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium">
                        {job.issues?.description}
                      </span>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        job.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                        job.status === 'on_the_way' ? 'bg-yellow-100 text-yellow-800' :
                        job.status === 'on_site' ? 'bg-orange-100 text-orange-800' :
                        job.status === 'completed' ? 'bg-green-100 text-green-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {job.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {job.people?.name} • {job.issues?.properties?.name} • 
                      {new Date(job.slot_start).toLocaleDateString()} at {new Date(job.slot_start).toLocaleTimeString()}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {job.status === 'scheduled' && (
                      <Button
                        size="sm"
                        onClick={() => handleUpdateJobStatus(job.id, 'on_the_way')}
                      >
                        On The Way
                      </Button>
                    )}
                    {job.status === 'on_the_way' && (
                      <Button
                        size="sm"
                        onClick={() => handleUpdateJobStatus(job.id, 'on_site')}
                      >
                        On Site
                      </Button>
                    )}
                    {job.status === 'on_site' && (
                      <Button
                        size="sm"
                        onClick={() => handleUpdateJobStatus(job.id, 'completed')}
                      >
                        Complete
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {jobs.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No jobs found
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

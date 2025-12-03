'use client';

import { useState, useEffect } from 'react';
import { useEventStream } from '@/hooks/useWebSocket';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { ScrollArea } from '../../components/ui/scroll-area';
import { Terminal, CheckCircle, XCircle, Zap } from 'lucide-react';
import { useToast } from '../../components/ui/use-toast';

interface ManagerCommandResult {
  id: string;
  command: string;
  programId?: string;
  userId: string;
  parsedIntent: {
    action: string;
    entities: any;
    confidence: number;
  };
  response: string;
  parsedResponse?: any; // New property for structured responses
  executedActions: Array<{
    type: string;
    params: any;
    result?: any;
    error?: string;
  }>;
  timestamp: Date;
}

interface ApprovalRequest {
  id: string;
  type: string;
  requested_by: string;
  action: string;
  reason: string;
  risk_level: string;
  context: any;
  created_at: string;
}

export default function ManagerAgentPage() {
  const [command, setCommand] = useState('');
  const [results, setResults] = useState<ManagerCommandResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingApprovals, setPendingApprovals] = useState<ApprovalRequest[]>([]);
  const { toast } = useToast();

  const fetchPendingApprovals = async () => {
    try {
      const response = await fetch('/api/v1/manager/approvals/pending');
      if (!response.ok) {
        throw new Error('Failed to fetch pending approvals');
      }
      const data = await response.json();
      setPendingApprovals(data.approvals);
    } catch (err: any) {
      console.error('Error fetching pending approvals:', err);
      // setError(err.message); // Don't show toast for background fetch errors
    }
  };

  // Use WebSocket for real-time updates
  const { events } = useEventStream();
  
  useEffect(() => {
    fetchPendingApprovals();
    // No more polling - WebSocket will update in real-time
  }, []);
  
  // Refetch on WebSocket events
  useEffect(() => {
    const approvalEvent = events.find(e => 
      e.type === 'human_action_request' || 
      e.type === 'approval:update'
    );
    if (approvalEvent) {
      fetchPendingApprovals();
    }
  }, [events]);

  const executeCommand = async (cmd: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/v1/manager/command', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ command: cmd, user_id: 'frontend-user' }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to execute command');
      }

      const result: ManagerCommandResult = await response.json();

      // Attempt to parse response for specific commands
      if (cmd === 'generate health report') {
        try {
          result.parsedResponse = JSON.parse(result.response);
        } catch (parseError) {
          console.warn('Failed to parse health report response as JSON:', parseError);
          // Keep original string response if parsing fails
        }
      }

      setResults((prev) => [result, ...prev]);
      toast({
        title: 'Command Executed',
        description: result.response,
      });
      fetchPendingApprovals(); // Refetch approvals after command submission
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred.');
      toast({
        title: 'Command Error',
        description: err.message || 'An unknown error occurred.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCommandSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;
    await executeCommand(command);
    setCommand('');
  };

  const quickActions = [
    { label: 'System Status', command: 'system status', danger: false },
    { label: 'Health Report', command: 'generate health report', danger: false },
    { label: 'Monitor Queues', command: 'monitor queues', danger: false },
    { label: 'Pause Queues', command: 'pause all queues', danger: true, warning: '⚠️ This will PAUSE ALL agent queues. Are you sure?' },
    { label: 'Resume Queues', command: 'resume all queues', danger: false },
    { label: 'Flush Redis', command: 'flush redis', danger: true, warning: '🔥 This will FLUSH ALL Redis data (cache & memory). This is DESTRUCTIVE. Confirm?' },
    { label: 'Flush Database', command: 'flush database', danger: true, warning: '💀 This will DELETE ALL FINDINGS from the database. This is IRREVERSIBLE. Confirm?' },
    { label: 'Kill All Jobs', command: 'kill all jobs', danger: true, warning: '🚫 This will KILL ALL running jobs immediately. Confirm?' },
  ];

  const handleQuickAction = (action: typeof quickActions[0]) => {
    if (action.danger && action.warning) {
      if (!window.confirm(action.warning)) {
        return;
      }
    }
    executeCommand(action.command);
  };

  const handleApprove = async (requestId: string) => {
    try {
      const response = await fetch(`/api/v1/manager/approvals/${requestId}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ user_id: 'frontend-user' }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to approve request');
      }

      toast({
        title: 'Approval Granted',
        description: `Request ${requestId} has been approved.`,
      });
      fetchPendingApprovals();
    } catch (err: any) {
      toast({
        title: 'Approval Error',
        description: err.message || 'An unknown error occurred.',
        variant: 'destructive',
      });
    }
  };

  const handleReject = async (requestId: string) => {
    try {
      const response = await fetch(`/api/v1/manager/approvals/${requestId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ user_id: 'frontend-user', reason: 'Rejected by user' }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to reject request');
      }

      toast({
        title: 'Approval Rejected',
        description: `Request ${requestId} has been rejected.`,
      });
      fetchPendingApprovals();
    } catch (err: any) {
      toast({
        title: 'Rejection Error',
        description: err.message || 'An unknown error occurred.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="flex flex-col h-full p-4">
      {/* Quick Actions Section */}
      <Card className="flex-shrink-0 mb-4">
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center">
            <Zap className="w-5 h-5 mr-2" /> Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {quickActions.map((action, idx) => (
              <Button
                key={idx}
                variant={action.danger ? "destructive" : "secondary"}
                onClick={() => handleQuickAction(action)}
                disabled={loading}
                className="w-full"
              >
                {action.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="flex-grow flex flex-col mb-4">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-lg font-semibold flex items-center">
            <Terminal className="w-5 h-5 mr-2" /> Manager Agent Console
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-grow flex flex-col">
          <ScrollArea className="flex-grow border rounded-md p-4 mb-4 bg-gray-50 dark:bg-gray-900">
            {results.length === 0 && (
              <p className="text-gray-500 dark:text-gray-400">No commands executed yet.</p>
            )}
            {results.map((res) => (
              <div key={res.id} className="mb-4 p-3 border rounded-md bg-white dark:bg-gray-800 shadow-sm">
                <p className="font-mono text-sm text-blue-600 dark:text-blue-400">
                  &gt; {res.command}
                </p>
                {res.command === 'generate health report' && res.parsedResponse ? (
                  <HealthReportDisplay report={res.parsedResponse} />
                ) : (
                  <p className="text-gray-800 dark:text-gray-200 mt-1">{res.response}</p>
                )}
                {res.executedActions.map((action, idx) => (
                  <div key={idx} className="ml-4 mt-2 text-sm">
                    <p className="text-gray-600 dark:text-gray-400">
                      Action: <span className="font-mono">{action.type}</span>
                    </p>
                    {action.result && (
                      <p className="text-green-600 dark:text-green-400">
                        Result: {JSON.stringify(action.result)}
                      </p>
                    )}
                    {action.error && (
                      <p className="text-red-600 dark:text-red-400">
                        Error: {action.error}
                      </p>
                    )}
                  </div>
                ))}
                <p className="text-xs text-gray-400 dark:text-gray-600 mt-2">
                  {new Date(res.timestamp).toLocaleString()}
                </p>
              </div>
            ))}
          </ScrollArea>
          <form onSubmit={handleCommandSubmit} className="flex gap-2">
            <Input
              type="text"
              placeholder="Enter command for Manager Agent (e.g., 'summarize findings for program X')"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              disabled={loading}
              className="flex-grow"
            />
            <Button type="submit" disabled={loading}>
              {loading ? 'Executing...' : 'Execute'}
            </Button>
          </form>
          {error && <p className="text-red-500 mt-2">{error}</p>}
        </CardContent>
      </Card>

      {/* Approval Workflow Section */}
      <Card className="flex-shrink-0">
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center">
            <CheckCircle className="w-5 h-5 mr-2" /> Pending Approvals ({pendingApprovals.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[200px] border rounded-md p-4 bg-gray-50 dark:bg-gray-900">
            {pendingApprovals.length === 0 && (
              <p className="text-gray-500 dark:text-gray-400">No pending approval requests.</p>
            )}
            {pendingApprovals.map((approval) => (
              <div key={approval.id} className="mb-4 p-3 border rounded-md bg-white dark:bg-gray-800 shadow-sm">
                <p className="font-semibold text-gray-800 dark:text-gray-200">
                  {approval.context?.parsedIntent?.action || approval.action}
                </p>
                <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                  Reason: {approval.reason}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Requested by: {approval.requested_by} | Risk: {approval.risk_level}
                </p>
                <div className="flex gap-2 mt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleApprove(approval.id)}
                    disabled={loading}
                  >
                    <CheckCircle className="w-4 h-4 mr-1" /> Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleReject(approval.id)}
                    disabled={loading}
                  >
                    <XCircle className="w-4 h-4 mr-1" /> Reject
                  </Button>
                </div>
              </div>
            ))}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

interface HealthReportProps {
  report: {
    timestamp: string;
    overall: 'healthy' | 'degraded' | 'critical';
    issues: Array<{
      type: string;
      severity: 'warning' | 'critical';
      message: string;
      action: string;
    }>;
    stats: {
      jobs: {
        active?: number;
        pending?: number;
        failed?: number;
        completed?: number;
      };
      system: {
        cpu: { count: number; model: string; speed: number };
        memory: { total: string; free: string; used: string; usagePercent: string };
        disk?: { total: string; used: string; available: string; usagePercent: string };
        loadAverage: number[];
      };
      process: {
        uptime: string;
        memory: { heapUsed: string; heapTotal: string; rss: string };
        pid: number;
      };
      error?: string;
    };
    error?: string;
  };
}

const HealthReportDisplay: React.FC<HealthReportProps> = ({ report }) => {
  const getOverallStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'text-green-500';
      case 'degraded':
        return 'text-yellow-500';
      case 'critical':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };

  return (
    <div className="mt-2 text-gray-800 dark:text-gray-200">
      <h3 className="text-md font-semibold mb-2">Health Report ({new Date(report.timestamp).toLocaleString()})</h3>
      <p className="mb-2">
        Overall Status: <span className={`font-bold ${getOverallStatusColor(report.overall)}`}>{report.overall.toUpperCase()}</span>
      </p>

      {report.issues && report.issues.length > 0 && (
        <div className="mb-2">
          <h4 className="font-semibold text-sm mb-1">Issues:</h4>
          <ul className="list-disc list-inside text-sm ml-2">
            {report.issues.map((issue, idx) => (
              <li key={idx} className={issue.severity === 'critical' ? 'text-red-400' : 'text-yellow-400'}>
                **{issue.severity.toUpperCase()}**: {issue.message} (Action: {issue.action})
              </li>
            ))}
          </ul>
        </div>
      )}

      {report.stats && (
        <div className="mb-2">
          <h4 className="font-semibold text-sm mb-1">Statistics:</h4>
          {report.stats.jobs && (
            <div className="ml-2 text-sm">
              <p>Jobs: Active: {report.stats.jobs.active || 0}, Pending: {report.stats.jobs.pending || 0}, Failed: {report.stats.jobs.failed || 0}, Completed: {report.stats.jobs.completed || 0}</p>
            </div>
          )}
          {report.stats.system && (
            <div className="ml-2 text-sm mt-1">
              <p>System Memory: Total: {report.stats.system.memory.total}, Used: {report.stats.system.memory.used} ({report.stats.system.memory.usagePercent})</p>
              {report.stats.system.disk && <p>Disk Usage: Used: {report.stats.system.disk.used}, Total: {report.stats.system.disk.total} ({report.stats.system.disk.usagePercent})</p>}
              <p>CPU Model: {report.stats.system.cpu.model} (Cores: {report.stats.system.cpu.count})</p>
            </div>
          )}
        </div>
      )}

      {report.error && (
        <p className="text-red-500 text-sm mt-2">Report Error: {report.error}</p>
      )}
    </div>
  );
};


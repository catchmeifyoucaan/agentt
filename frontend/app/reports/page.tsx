'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { ScrollArea } from '../../components/ui/scroll-area';
import { FileText, Send } from 'lucide-react';

export default function ReportsPage() {
  const [findingId, setFindingId] = useState('');
  const [reportResult, setReportResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateReport = async () => {
    setLoading(true);
    setError(null);
    setReportResult(null);

    if (!findingId.trim()) {
      setError('Please enter a Finding ID.');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`/api/v1/enhanced/reports/generate/${findingId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ /* additional report parameters can go here */ }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate report');
      }

      const result = await response.json();
      setReportResult(result);

    } catch (err: any) {
      setError(err.message || 'An unknown error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full p-4">
      <Card className="flex-shrink-0 mb-4">
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center">
            <FileText className="w-5 h-5 mr-2" /> Report Generator
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-400 mb-4">
            Generate comprehensive vulnerability reports for specific findings.
          </p>
          <div className="flex gap-2 mb-4">
            <Input
              type="text"
              placeholder="Enter Finding ID (e.g., a8c3d7b2-1e9f-4b5c-8d7e-2f1a3b4c5d6e)"
              value={findingId}
              onChange={(e) => setFindingId(e.target.value)}
              disabled={loading}
              className="flex-grow"
            />
            <Button onClick={generateReport} disabled={loading || !findingId.trim()}>
              <Send className="w-4 h-4 mr-2" />
              {loading ? 'Generating...' : 'Generate Report'}
            </Button>
          </div>
          {error && <p className="text-red-500 mt-2">{error}</p>}
        </CardContent>
      </Card>

      {reportResult && (
        <Card className="flex-grow flex flex-col">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center">
              Report Details
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-grow">
            <ScrollArea className="h-full border rounded-md p-4 bg-gray-50 dark:bg-gray-900">
              <pre className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                {JSON.stringify(reportResult, null, 2)}
              </pre>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

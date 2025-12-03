'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { ScrollArea } from '../../components/ui/scroll-area';
import { Brain, RefreshCcw } from 'lucide-react';

export default function EvolutionPage() {
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzePerformance = async () => {
    setLoading(true);
    setError(null);
    setAnalysisResult(null);

    try {
      const response = await fetch('/api/v1/evolution/selfAnalyzer/analyzePerformance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ /* potentially add params here later */ }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to analyze performance');
      }

      const result = await response.json();
      setAnalysisResult(result);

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
            <Brain className="w-5 h-5 mr-2" /> Self Analyzer (Evolution Module)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-400 mb-4">
            Analyze agent performance and suggest optimizations.
          </p>
          <Button onClick={analyzePerformance} disabled={loading}>
            <RefreshCcw className="w-4 h-4 mr-2" />
            {loading ? 'Analyzing...' : 'Analyze Performance'}
          </Button>
          {error && <p className="text-red-500 mt-2">{error}</p>}
        </CardContent>
      </Card>

      {analysisResult && (
        <Card className="flex-grow flex flex-col">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center">
              Analysis Results
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-grow">
            <ScrollArea className="h-full border rounded-md p-4 bg-gray-50 dark:bg-gray-900">
              <pre className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                {JSON.stringify(analysisResult, null, 2)}
              </pre>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

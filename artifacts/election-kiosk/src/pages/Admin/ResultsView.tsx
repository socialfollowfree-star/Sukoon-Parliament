import React from 'react';
import { useRoute, Link } from 'wouter';
import { useGetElectionResults, getGetElectionResultsQueryKey } from '@workspace/api-client-react';
import { AdminLayout } from '@/components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Trophy, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function ResultsView() {
  const [match, params] = useRoute('/admin/elections/:id/results');
  const id = parseInt(params?.id || "0");
  const { data: results, isLoading } = useGetElectionResults(id, { query: { queryKey: getGetElectionResultsQueryKey(id), enabled: !!id, refetchInterval: 5000 } });

  if (isLoading) return <AdminLayout><div className="p-12 text-center animate-pulse text-lg font-serif">Loading Live Results...</div></AdminLayout>;
  if (!results) return <AdminLayout><div className="p-12 text-center text-muted-foreground text-lg">Results not found.</div></AdminLayout>;

  return (
    <AdminLayout>
      <div className="mb-8">
        <Button variant="ghost" asChild className="mb-6 -ml-4 text-muted-foreground hover:text-foreground">
          <Link href="/admin/elections"><ArrowLeft className="w-4 h-4 mr-2"/> Back to Elections</Link>
        </Button>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-5xl font-serif font-bold text-foreground">Live Results</h2>
            <p className="text-muted-foreground mt-2 text-xl">{results.electionName}</p>
          </div>
          <div className="bg-primary/10 text-primary px-6 py-4 rounded-xl border border-primary/20 flex items-center gap-4 shadow-sm">
            <Users className="w-8 h-8" />
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-widest font-bold opacity-80">Total Ballots</span>
              <span className="font-bold text-2xl leading-none mt-1">{results.totalVoters}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {results.categories.map(category => (
          <Card key={category.categoryId} className="shadow-lg border-0 overflow-hidden">
            <CardHeader className="bg-muted/30 border-b p-6 md:p-8">
              <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                <CardTitle className="text-3xl font-serif">{category.categoryName}</CardTitle>
                <Badge variant="secondary" className="text-sm px-4 py-1.5 w-fit font-bold">{category.totalVotes} Votes Cast</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-6 md:p-8">
              <div className="space-y-8">
                {category.candidates
                  .sort((a, b) => b.voteCount - a.voteCount)
                  .map((candidate, idx) => {
                    const isLeader = idx === 0 && candidate.voteCount > 0;
                    return (
                      <div key={candidate.candidateId} className="relative">
                        <div className="flex justify-between items-end mb-3">
                          <div className="flex items-center gap-3">
                            {isLeader && <Trophy className="w-6 h-6 text-yellow-500 animate-pulse" />}
                            <span className={`font-bold text-xl ${isLeader ? 'text-foreground' : 'text-muted-foreground'}`}>{candidate.candidateName}</span>
                            <span className="text-muted-foreground text-sm font-medium">({candidate.classSection})</span>
                          </div>
                          <div className="text-right">
                            <span className={`font-bold text-2xl ${isLeader ? 'text-primary' : 'text-muted-foreground'}`}>{candidate.voteCount}</span>
                            <span className="text-muted-foreground ml-2 text-sm font-bold w-16 inline-block">({candidate.percentage.toFixed(1)}%)</span>
                          </div>
                        </div>
                        <Progress 
                          value={candidate.percentage} 
                          className={`h-5 shadow-inner ${isLeader ? '[&>div]:bg-primary [&>div]:shadow-[0_0_10px_rgba(var(--primary),0.5)]' : '[&>div]:bg-muted-foreground/30'}`} 
                        />
                      </div>
                    );
                  })}
                {category.candidates.length === 0 && (
                  <p className="text-muted-foreground italic">No candidates available.</p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {results.categories.length === 0 && (
          <div className="text-center p-20 border-2 border-dashed rounded-xl bg-muted/10">
            <p className="text-2xl font-serif text-muted-foreground">No categories setup for this election.</p>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

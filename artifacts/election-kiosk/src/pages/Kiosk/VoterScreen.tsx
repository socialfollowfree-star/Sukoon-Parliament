import React, { useEffect, useState } from 'react';
import { useGetKioskState, useListCategories, useListCandidates, useSubmitBallot, useLockKiosk, getGetKioskStateQueryKey, getListCategoriesQueryKey, getListCandidatesQueryKey } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';

function CategoryGroup({ categoryId, categoryName, selectedCandidateId, onSelect }: any) {
  const { data: candidates, isLoading } = useListCandidates({ categoryId }, { query: { queryKey: getListCandidatesQueryKey({ categoryId }), enabled: !!categoryId } });

  if (isLoading) return <div className="p-6 text-center text-muted-foreground animate-pulse">Loading candidates...</div>;
  if (!candidates?.length) return null;

  return (
    <div className="mb-8">
      {/* Category heading — teal-green strip matching banner accent */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-1.5 h-8 rounded-full bg-secondary" />
        <h3 className="text-xl font-serif font-bold text-primary">{categoryName}</h3>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {candidates.map(candidate => (
          <Card
            key={candidate.id}
            className={`cursor-pointer transition-all duration-200 border-2 overflow-hidden ${
              selectedCandidateId === candidate.id
                ? 'border-secondary bg-secondary/5 shadow-md ring-2 ring-secondary/30 scale-[1.02]'
                : 'border-border hover:border-secondary/40 hover:bg-accent/30 hover:shadow-sm'
            }`}
            onClick={() => onSelect(candidate.id)}
          >
            <CardContent className="p-0 flex flex-col h-full">
              <div className="flex-1 p-4 flex flex-col items-center text-center gap-3">
                {candidate.photoUrl ? (
                  <img
                    src={candidate.photoUrl}
                    alt={candidate.name}
                    className="w-20 h-20 rounded-full object-cover border-4 border-background shadow-sm bg-muted"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center text-3xl font-serif text-muted-foreground shadow-sm border-4 border-background">
                    {candidate.name.charAt(0)}
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-base text-foreground mb-1 leading-tight">{candidate.name}</h4>
                  <Badge
                    variant="secondary"
                    className="text-xs mb-1.5 bg-primary/10 text-primary border-none font-medium"
                  >
                    {candidate.classSection}
                  </Badge>
                  {candidate.partyLogoUrl && (
                    <img src={candidate.partyLogoUrl} alt="Party Logo" className="w-7 h-7 object-contain mx-auto mt-1.5" />
                  )}
                  {candidate.manifesto && (
                    <p className="text-xs text-muted-foreground mt-2 line-clamp-2 italic">"{candidate.manifesto}"</p>
                  )}
                </div>
              </div>
              {/* Selection indicator strip */}
              <div
                className={`py-2 text-center text-sm font-semibold tracking-wide transition-colors ${
                  selectedCandidateId === candidate.id
                    ? 'bg-secondary text-white'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {selectedCandidateId === candidate.id ? '✓ Selected' : 'Tap to Select'}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default function VoterScreen() {
  const { data: kioskState } = useGetKioskState({ query: { queryKey: getGetKioskStateQueryKey(), refetchInterval: 3000 } });
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [votes, setVotes] = useState<Record<number, number>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  const submitBallot = useSubmitBallot();
  const lockKiosk = useLockKiosk();

  const { data: categories } = useListCategories(
    { electionId: kioskState?.activeElectionId || 0 },
    { query: { queryKey: getListCategoriesQueryKey({ electionId: kioskState?.activeElectionId || 0 }), enabled: !kioskState?.isLocked && !!kioskState?.activeElectionId } }
  );

  useEffect(() => {
    if (kioskState && !kioskState.isLocked && !sessionToken) {
      setSessionToken(crypto.randomUUID());
      setVotes({});
    } else if (kioskState?.isLocked && sessionToken) {
      setSessionToken(null);
    }
  }, [kioskState, sessionToken]);

  if (!kioskState) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-xl text-primary font-serif">Initializing Kiosk…</div>
      </div>
    );
  }

  /* ── Locked / Thank-you screen ──────────────────────────────── */
  if (kioskState.isLocked) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-primary text-white p-8 text-center">
        <CheckCircle2 className="w-24 h-24 mb-6 opacity-90" />
        <h1 className="text-5xl md:text-6xl font-serif font-bold mb-5 tracking-tight">Thank You!</h1>
        <p className="text-xl md:text-2xl opacity-85 max-w-xl font-light leading-relaxed">
          Your vote has been securely recorded.<br />
          Please step aside and allow the next student.
        </p>
        <div className="mt-10 text-sm opacity-60 uppercase tracking-widest font-medium">
          Lead with Integrity · Serve with Responsibility
        </div>
      </div>
    );
  }

  /* ── No active election ─────────────────────────────────────── */
  if (!kioskState.activeElectionId) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-8 text-center">
        <ShieldAlert className="w-20 h-20 text-muted-foreground mb-5" />
        <h1 className="text-3xl font-serif font-bold mb-3 text-primary">No Active Election</h1>
        <p className="text-lg text-muted-foreground">Please wait for the administrator to set up the kiosk.</p>
      </div>
    );
  }

  const handleVote = (categoryId: number, candidateId: number) => {
    setVotes(prev => ({ ...prev, [categoryId]: candidateId }));
  };

  const isComplete = categories?.length ? categories.every(c => votes[c.id]) : false;

  const handleSubmit = () => {
    if (!isComplete || !sessionToken || !kioskState.activeElectionId) return;

    const votesList = Object.entries(votes).map(([catId, candId]) => ({
      categoryId: parseInt(catId),
      candidateId: candId,
    }));

    submitBallot.mutate(
      { data: { electionId: kioskState.activeElectionId, sessionToken, votes: votesList } },
      {
        onSuccess: () => {
          toast.success('Ballot submitted successfully');
          setConfirmOpen(false);
          lockKiosk.mutate(undefined as unknown as void);
        },
        onError: (err) => {
          toast.error('Failed to submit ballot');
          console.error(err);
        },
      }
    );
  };

  /* ── Ballot screen ──────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Banner header ── */}
      <header className="sticky top-0 z-20 shadow-md">
        <div className="relative bg-[#eef2e0]">
          <img
            src="/banner.jpg"
            alt="Sukoon English School – Student Parliament Election 2026-27"
            className="w-full object-cover object-center"
            style={{ height: 'clamp(120px, 14vw, 195px)' }}
          />
          {/* Status pill – overlaid bottom-right */}
          <div className="absolute bottom-2.5 right-3 hidden sm:flex items-center gap-1.5 bg-white/80 backdrop-blur-sm rounded-full px-3 py-1 shadow text-xs font-semibold text-[#1c3557]">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            Active & Secure
          </div>
        </div>
        {/* Sub-bar: election name + progress */}
        <div className="bg-primary text-white px-4 py-2 flex items-center justify-between text-sm">
          <span className="font-semibold tracking-wide">
            {kioskState.activeElectionName || 'Official Student Voting Ballot'}
          </span>
          <span className="opacity-80">
            {Object.keys(votes).length} / {categories?.length || 0} categories selected
          </span>
        </div>
      </header>

      {/* ── Ballot body ── */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-6 pb-28">
        <div className="mb-6">
          <h2 className="text-2xl font-serif font-bold text-primary mb-1">Cast Your Ballot</h2>
          <p className="text-muted-foreground text-sm">Select one candidate for each category below. You must complete all categories before submitting.</p>
        </div>

        {categories?.map(category => (
          <CategoryGroup
            key={category.id}
            categoryId={category.id}
            categoryName={category.name}
            selectedCandidateId={votes[category.id]}
            onSelect={(candId: number) => handleVote(category.id, candId)}
          />
        ))}
      </main>

      {/* ── Sticky submit bar ── */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur border-t border-border shadow-[0_-4px_24px_rgba(28,53,87,0.10)]">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Progress bar */}
          <div className="w-full sm:w-64">
            <div className="flex justify-between text-xs font-medium text-muted-foreground mb-1">
              <span>Progress</span>
              <span className="text-primary font-bold">{Object.keys(votes).length} / {categories?.length || 0}</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-secondary rounded-full transition-all duration-500"
                style={{ width: `${categories?.length ? (Object.keys(votes).length / categories.length) * 100 : 0}%` }}
              />
            </div>
          </div>

          <Button
            size="lg"
            className="w-full sm:w-auto px-10 text-base font-bold bg-primary hover:bg-primary/90 text-white shadow-md disabled:opacity-40"
            disabled={!isComplete || submitBallot.isPending}
            onClick={() => setConfirmOpen(true)}
          >
            {isComplete ? 'Review & Submit Ballot →' : `Select All ${categories?.length || ''} Categories to Continue`}
          </Button>
        </div>
      </div>

      {/* ── Confirmation dialog ── */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-serif">Confirm Your Ballot</DialogTitle>
            <DialogDescription className="text-sm">
              Please review your selections. Once submitted this cannot be changed.
            </DialogDescription>
          </DialogHeader>
          <div className="py-3 space-y-2">
            {categories?.map(cat => (
              <div key={cat.id} className="flex justify-between items-center px-4 py-3 bg-accent/40 rounded-lg border border-border">
                <span className="font-medium text-sm text-foreground">{cat.name}</span>
                <CheckCircle2 className="w-5 h-5 text-secondary flex-shrink-0" />
              </div>
            ))}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="default" onClick={() => setConfirmOpen(false)}>
              Go Back
            </Button>
            <Button
              size="default"
              className="bg-primary hover:bg-primary/90 text-white"
              onClick={handleSubmit}
              disabled={submitBallot.isPending}
            >
              {submitBallot.isPending ? 'Submitting…' : 'Confirm & Submit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

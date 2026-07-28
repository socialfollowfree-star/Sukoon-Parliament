import React, { useEffect, useState } from 'react';
import { useGetKioskState, useListCategories, useListCandidates, useSubmitBallot, useLockKiosk } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';

function CategoryGroup({ categoryId, categoryName, selectedCandidateId, onSelect }: any) {
  const { data: candidates, isLoading } = useListCandidates({ categoryId }, { query: { enabled: !!categoryId } });

  if (isLoading) return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading candidates...</div>;
  if (!candidates?.length) return null;

  return (
    <div className="mb-12">
      <h3 className="text-2xl font-serif text-primary border-b-2 border-primary/20 pb-2 mb-6">{categoryName}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {candidates.map(candidate => (
          <Card 
            key={candidate.id} 
            className={`cursor-pointer transition-all duration-200 border-2 overflow-hidden ${selectedCandidateId === candidate.id ? 'border-primary bg-primary/5 shadow-md scale-[1.02]' : 'border-transparent hover:border-primary/30 hover:bg-muted/50'}`}
            onClick={() => onSelect(candidate.id)}
          >
            <CardContent className="p-0 flex flex-col h-full">
              <div className="flex-1 p-6 flex flex-col items-center text-center gap-4">
                {candidate.photoUrl ? (
                  <img src={candidate.photoUrl} alt={candidate.name} className="w-32 h-32 rounded-full object-cover border-4 border-background shadow-sm bg-muted" />
                ) : (
                  <div className="w-32 h-32 rounded-full bg-muted flex items-center justify-center text-4xl font-serif text-muted-foreground shadow-sm">
                    {candidate.name.charAt(0)}
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-xl text-foreground mb-1">{candidate.name}</h4>
                  <Badge variant="secondary" className="mb-2 bg-secondary/10 text-secondary border-none">{candidate.classSection}</Badge>
                  {candidate.partyLogoUrl && (
                    <img src={candidate.partyLogoUrl} alt="Party Logo" className="w-8 h-8 object-contain mx-auto mt-2" />
                  )}
                  {candidate.manifesto && (
                    <p className="text-sm text-muted-foreground mt-3 line-clamp-3 italic">"{candidate.manifesto}"</p>
                  )}
                </div>
              </div>
              <div className={`p-3 text-center font-medium transition-colors ${selectedCandidateId === candidate.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                {selectedCandidateId === candidate.id ? 'Selected' : 'Tap to Select'}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default function VoterScreen() {
  const { data: kioskState } = useGetKioskState({ query: { refetchInterval: 3000 } });
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [votes, setVotes] = useState<Record<number, number>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  
  const submitBallot = useSubmitBallot();
  const lockKiosk = useLockKiosk();

  const { data: categories } = useListCategories(
    { electionId: kioskState?.activeElectionId || 0 }, 
    { query: { enabled: !kioskState?.isLocked && !!kioskState?.activeElectionId } }
  );

  useEffect(() => {
    if (kioskState && !kioskState.isLocked && !sessionToken) {
      setSessionToken(crypto.randomUUID());
      setVotes({});
    } else if (kioskState?.isLocked && sessionToken) {
      setSessionToken(null);
    }
  }, [kioskState, sessionToken]);

  if (!kioskState) return <div className="min-h-screen flex items-center justify-center bg-background"><div className="animate-pulse text-xl text-primary font-serif">Initializing Kiosk...</div></div>;

  if (kioskState.isLocked) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-primary text-primary-foreground p-8 text-center selection:bg-transparent">
        <CheckCircle2 className="w-32 h-32 mb-8 opacity-80" />
        <h1 className="text-5xl md:text-7xl font-serif font-bold mb-6 tracking-tight">Thank You.</h1>
        <p className="text-2xl md:text-3xl opacity-90 max-w-2xl font-light">
          Your vote has been securely recorded. Please step away and allow the next voter.
        </p>
      </div>
    );
  }

  if (!kioskState.activeElectionId) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-8 text-center">
        <ShieldAlert className="w-24 h-24 text-muted-foreground mb-6" />
        <h1 className="text-4xl font-serif font-bold mb-4 text-primary">No Active Election</h1>
        <p className="text-xl text-muted-foreground">Please wait for the poll worker to set up the kiosk.</p>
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
      candidateId: candId
    }));

    submitBallot.mutate({
      data: {
        electionId: kioskState.activeElectionId,
        sessionToken,
        votes: votesList
      }
    }, {
      onSuccess: () => {
        toast.success("Ballot submitted successfully");
        setConfirmOpen(false);
        lockKiosk.mutate({});
      },
      onError: (err) => {
        toast.error("Failed to submit ballot");
        console.error(err);
      }
    });
  };

  return (
    <div className="min-h-screen bg-background pb-32">
      <header className="bg-primary text-primary-foreground p-6 sticky top-0 z-10 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold tracking-tight">Sukoon Edu Village</h1>
            <h2 className="text-primary-foreground/80 font-medium text-lg mt-1">{kioskState.activeElectionName || "Election"}</h2>
          </div>
          <div className="text-right hidden md:block">
            <p className="text-sm font-medium opacity-80 uppercase tracking-widest mb-1">Status</p>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-400 animate-pulse shadow-[0_0_10px_rgba(74,222,128,0.8)]" />
              <span className="font-bold">Active & Secure</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 md:p-8 mt-8">
        <div className="mb-12 text-center md:text-left">
          <h2 className="text-4xl font-serif font-bold text-foreground mb-4">Cast Your Ballot</h2>
          <p className="text-xl text-muted-foreground">Select one candidate for each category below.</p>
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

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t shadow-[0_-10px_40px_rgba(0,0,0,0.1)] p-4 md:p-6 z-20">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-lg font-medium text-muted-foreground">
            Categories selected: <span className="text-foreground font-bold">{Object.keys(votes).length}</span> / {categories?.length || 0}
          </div>
          <Button 
            size="xl" 
            className="w-full md:w-auto px-16 text-lg"
            disabled={!isComplete || submitBallot.isPending}
            onClick={() => setConfirmOpen(true)}
          >
            Review & Submit Ballot
          </Button>
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl">Submit Ballot?</DialogTitle>
            <DialogDescription className="text-base">
              Are you sure you want to submit your votes? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-3">
            {categories?.map(cat => {
              return (
                <div key={cat.id} className="flex justify-between items-center p-4 bg-muted rounded-lg">
                  <span className="font-medium text-foreground">{cat.name}</span>
                  <CheckCircle2 className="w-6 h-6 text-primary" />
                </div>
              );
            })}
          </div>
          <DialogFooter className="gap-3 sm:gap-0">
            <Button variant="outline" size="lg" onClick={() => setConfirmOpen(false)}>Go Back</Button>
            <Button size="lg" onClick={handleSubmit} disabled={submitBallot.isPending}>
              {submitBallot.isPending ? 'Submitting...' : 'Confirm & Submit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import React, { useState } from 'react';
import { useGetKioskState, useGetElectionSummary, useUnlockKiosk, useResetElectionVotes, useListElections, useSetKioskElection, getGetElectionSummaryQueryKey } from '@workspace/api-client-react';
import { AdminLayout } from '@/components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Users, CheckCircle, Clock, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';

export default function Dashboard() {
  const { data: kioskState, refetch: refetchKiosk } = useGetKioskState();
  const { data: elections } = useListElections();
  const { data: summary } = useGetElectionSummary(kioskState?.activeElectionId || 0, { 
    query: { queryKey: getGetElectionSummaryQueryKey(kioskState?.activeElectionId || 0), enabled: !!kioskState?.activeElectionId, refetchInterval: 5000 } 
  });
  
  const setKioskElection = useSetKioskElection();
  const unlockKiosk = useUnlockKiosk();
  const resetVotes = useResetElectionVotes();

  const [unlockPin, setUnlockPin] = useState('');
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [resetPin, setResetPin] = useState('');
  const [resetOpen, setResetOpen] = useState(false);

  const handleSetElection = (val: string) => {
    setKioskElection.mutate({ data: { electionId: parseInt(val) } }, {
      onSuccess: () => { toast.success("Active election updated"); refetchKiosk(); }
    });
  };

  const handleUnlock = () => {
    unlockKiosk.mutate({ data: { pin: unlockPin } }, {
      onSuccess: () => { toast.success("Kiosk unlocked for next voter"); setUnlockOpen(false); setUnlockPin(''); refetchKiosk(); },
      onError: () => { toast.error("Invalid PIN"); setUnlockPin(''); }
    });
  };

  const handleReset = () => {
    if (!kioskState?.activeElectionId) return;
    resetVotes.mutate({ id: kioskState.activeElectionId, data: { pin: resetPin } }, {
      onSuccess: () => { toast.success("Votes reset"); setResetOpen(false); setResetPin(''); },
      onError: () => { toast.error("Invalid PIN or failed to reset"); setResetPin(''); }
    });
  };

  return (
    <AdminLayout>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-4xl font-serif font-bold text-foreground">Command Center</h2>
          <p className="text-muted-foreground mt-2 text-lg">Live monitoring and kiosk control.</p>
        </div>
        <div className="bg-card border rounded-xl p-2 flex items-center shadow-sm">
          <span className="text-sm font-medium px-4 whitespace-nowrap">Active Election:</span>
          <Select value={kioskState?.activeElectionId?.toString() || ""} onValueChange={handleSetElection}>
            <SelectTrigger className="w-[240px] border-none shadow-none bg-muted rounded-md h-10 font-medium">
              <SelectValue placeholder="Select Election" />
            </SelectTrigger>
            <SelectContent>
              {elections?.map(e => (
                <SelectItem key={e.id} value={e.id.toString()} className="font-medium">{e.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {kioskState?.activeElectionId ? (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="shadow-md border-0">
              <CardContent className="p-8 flex items-center gap-6">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                  <Users className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Total Voters</p>
                  <p className="text-4xl font-bold font-serif mt-1">{summary?.totalVoters || 0}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="shadow-md border-0">
              <CardContent className="p-8 flex items-center gap-6">
                <div className="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center text-secondary">
                  <Clock className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Kiosk Status</p>
                  <div className="mt-1">
                    {kioskState.isLocked ? (
                      <span className="text-primary flex items-center gap-2 text-xl font-bold">
                        <CheckCircle className="w-6 h-6"/> Locked & Ready
                      </span>
                    ) : (
                      <span className="text-orange-500 flex items-center gap-2 text-xl font-bold">
                        <ShieldAlert className="w-6 h-6"/> In Use
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-primary text-primary-foreground border-none shadow-md overflow-hidden relative">
              <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 rounded-full bg-white/10" />
              <CardContent className="p-8 flex flex-col justify-center h-full relative z-10">
                <Button 
                  variant="secondary" 
                  size="xl"
                  className="w-full font-bold shadow-lg text-lg"
                  onClick={() => setUnlockOpen(true)}
                  disabled={!kioskState.isLocked}
                >
                  Ready Next Voter
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Results Summary */}
          <Card className="shadow-md border-0">
            <CardHeader className="p-6 border-b bg-muted/30">
              <CardTitle className="text-xl font-serif">Leading Candidates Overview</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {summary?.categorySummaries?.map((cat, i) => (
                <div key={cat.categoryId} className={`p-6 flex items-center justify-between ${i !== 0 ? 'border-t' : ''} hover:bg-muted/10 transition-colors`}>
                  <div>
                    <p className="font-bold text-lg">{cat.categoryName}</p>
                    <p className="text-sm text-muted-foreground mt-1">{cat.totalVotes} total votes cast</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary text-xl font-serif">{cat.leadingCandidate || "No votes yet"}</p>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mt-1">Current Leader</p>
                  </div>
                </div>
              ))}
              {(!summary?.categorySummaries || summary.categorySummaries.length === 0) && (
                <div className="p-12 text-center text-muted-foreground text-lg">No categories configured for this election.</div>
              )}
            </CardContent>
          </Card>

          <div className="mt-8 flex justify-end">
            <Button variant="outline" className="text-destructive hover:bg-destructive hover:text-white border-destructive/20 h-12 px-6 font-medium" onClick={() => setResetOpen(true)}>
              Danger: Reset All Votes
            </Button>
          </div>
        </>
      ) : (
        <Card className="border-dashed border-2 shadow-none bg-transparent">
          <CardContent className="p-16 text-center">
            <ShieldAlert className="w-20 h-20 text-muted-foreground mx-auto mb-6 opacity-30" />
            <h3 className="text-2xl font-bold font-serif mb-2">No Election Selected</h3>
            <p className="text-muted-foreground text-lg max-w-md mx-auto">Please select an active election from the dropdown menu to manage the kiosk and monitor live statistics.</p>
          </CardContent>
        </Card>
      )}

      {/* Unlock Dialog */}
      <Dialog open={unlockOpen} onOpenChange={setUnlockOpen}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle className="text-2xl text-center">Unlock Kiosk</DialogTitle>
            <DialogDescription className="text-center">Enter PIN to authorize the next voter.</DialogDescription>
          </DialogHeader>
          <div className="py-6">
            <input 
              type="password" 
              maxLength={4}
              className="w-full text-center text-4xl tracking-[0.5em] h-16 rounded-xl border-2 focus:border-primary focus:outline-none focus:ring-0 shadow-sm"
              placeholder="••••"
              value={unlockPin}
              onChange={e => setUnlockPin(e.target.value.replace(/\D/g, ''))}
            />
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-0">
            <Button variant="outline" size="lg" className="w-full" onClick={() => setUnlockOpen(false)}>Cancel</Button>
            <Button size="lg" className="w-full" onClick={handleUnlock} disabled={unlockPin.length !== 4}>Unlock</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Dialog */}
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="sm:max-w-xs border-destructive">
          <DialogHeader>
            <DialogTitle className="text-2xl text-center text-destructive">Reset All Votes</DialogTitle>
            <DialogDescription className="text-center font-medium text-destructive/80">This action is irreversible. Enter PIN to confirm.</DialogDescription>
          </DialogHeader>
          <div className="py-6">
            <input 
              type="password" 
              maxLength={4}
              className="w-full text-center text-4xl tracking-[0.5em] h-16 rounded-xl border-2 focus:border-destructive focus:outline-none focus:ring-0 shadow-sm"
              placeholder="••••"
              value={resetPin}
              onChange={e => setResetPin(e.target.value.replace(/\D/g, ''))}
            />
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-0">
            <Button variant="outline" size="lg" className="w-full" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button variant="destructive" size="lg" className="w-full" onClick={handleReset} disabled={resetPin.length !== 4}>Confirm Reset</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

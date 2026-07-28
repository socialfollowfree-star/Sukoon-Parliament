import React, { useState } from 'react';
import { Link } from 'wouter';
import { useListElections, useCreateElection, getListElectionsQueryKey, useUpdateElection } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Edit2, BarChart2 } from 'lucide-react';
import { toast } from 'sonner';

export default function Elections() {
  const queryClient = useQueryClient();
  const { data: elections, isLoading } = useListElections();
  const createElection = useCreateElection();
  
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');

  const handleCreate = () => {
    if (!name) return;
    createElection.mutate({ data: { name, status: 'draft' } }, {
      onSuccess: () => {
        toast.success("Election created");
        setCreateOpen(false);
        setName('');
        queryClient.invalidateQueries({ queryKey: getListElectionsQueryKey() });
      }
    });
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-4xl font-serif font-bold text-foreground">Elections</h2>
          <p className="text-muted-foreground mt-2 text-lg">Manage voting events and setup ballots.</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} size="lg" className="gap-2 font-bold shadow-md">
          <Plus className="w-5 h-5" /> New Election
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center p-12 text-muted-foreground animate-pulse text-lg">Loading elections...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {elections?.map(election => (
            <Card key={election.id} className="hover:shadow-lg transition-all duration-300 border-0 shadow-md">
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-6">
                  <Badge 
                    variant={election.status === 'active' ? 'default' : 'secondary'}
                    className={`px-3 py-1 font-semibold ${election.status === 'active' ? 'bg-green-500 hover:bg-green-600' : ''}`}
                  >
                    {election.status.toUpperCase()}
                  </Badge>
                  <div className="text-sm font-medium text-muted-foreground">
                    {new Date(election.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <h3 className="text-2xl font-bold font-serif mb-8 line-clamp-2">{election.name}</h3>
                <div className="flex gap-3">
                  <Button variant="outline" asChild className="flex-1 font-semibold border-2 h-11">
                    <Link href={`/admin/elections/${election.id}`}>
                      <Edit2 className="w-4 h-4 mr-2" /> Setup
                    </Link>
                  </Button>
                  <Button variant="secondary" asChild className="flex-1 font-semibold h-11">
                    <Link href={`/admin/elections/${election.id}/results`}>
                      <BarChart2 className="w-4 h-4 mr-2" /> Results
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {elections?.length === 0 && (
            <div className="col-span-full p-16 text-center border-2 border-dashed rounded-xl">
              <h3 className="text-xl font-bold mb-2">No Elections Found</h3>
              <p className="text-muted-foreground">Create an election to get started.</p>
            </div>
          )}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl">Create New Election</DialogTitle>
          </DialogHeader>
          <div className="py-6">
            <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3 block">Election Name</label>
            <Input 
              value={name} 
              onChange={e => setName(e.target.value)} 
              placeholder="e.g. Student Council 2024" 
              className="h-14 text-lg"
            />
          </div>
          <DialogFooter className="gap-3 sm:gap-0">
            <Button variant="outline" size="lg" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button size="lg" onClick={handleCreate} disabled={!name || createElection.isPending}>
              {createElection.isPending ? 'Creating...' : 'Create Election'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

import React, { useState } from 'react';
import { useRoute, Link } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { 
  useGetElection, useUpdateElection, 
  useListCategories, useCreateCategory, useDeleteCategory, 
  useListCandidates, useCreateCandidate, useUpdateCandidate, useDeleteCandidate,
  getListCategoriesQueryKey, getListCandidatesQueryKey, getGetElectionQueryKey
} from '@workspace/api-client-react';
import { AdminLayout } from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { FileUpload } from '@/components/FileUpload';
import { Plus, Trash2, Edit2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

function CandidateItem({ candidate, onEdit, onDelete }: any) {
  return (
    <div className="flex items-center justify-between p-4 border-2 rounded-xl bg-background hover:border-primary/30 transition-colors shadow-sm">
      <div className="flex items-center gap-5">
        {candidate.photoUrl ? (
          <img src={candidate.photoUrl} alt={candidate.name} className="w-14 h-14 rounded-full object-cover bg-muted border" />
        ) : (
          <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center font-bold font-serif text-muted-foreground text-xl">
            {candidate.name.charAt(0)}
          </div>
        )}
        <div>
          <p className="font-bold text-lg leading-tight">{candidate.name}</p>
          <p className="text-sm font-medium text-muted-foreground mt-1">{candidate.classSection}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => onEdit(candidate)}>
          <Edit2 className="w-4 h-4 text-muted-foreground" />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => onDelete(candidate.id)} className="hover:text-destructive hover:bg-destructive/10">
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

function CategoryCard({ category, electionId }: any) {
  const queryClient = useQueryClient();
  const { data: candidates } = useListCandidates({ categoryId: category.id }, { query: { queryKey: getListCandidatesQueryKey({ categoryId: category.id }), enabled: !!category.id } });
  const deleteCategory = useDeleteCategory();
  const deleteCandidate = useDeleteCandidate();
  
  const [candOpen, setCandOpen] = useState(false);
  const [editCand, setEditCand] = useState<any>(null);
  const [delCatOpen, setDelCatOpen] = useState(false);

  const handleDeleteCategory = () => {
    deleteCategory.mutate({ id: category.id }, {
      onSuccess: () => {
        toast.success("Category deleted");
        setDelCatOpen(false);
        queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey({ electionId }) });
      }
    });
  };

  const handleDeleteCandidate = (candId: number) => {
    if(confirm("Delete this candidate?")) {
      deleteCandidate.mutate({ id: candId }, {
        onSuccess: () => {
          toast.success("Candidate deleted");
          queryClient.invalidateQueries({ queryKey: getListCandidatesQueryKey({ categoryId: category.id }) });
        }
      });
    }
  };

  const openEdit = (cand: any) => {
    setEditCand(cand);
    setCandOpen(true);
  };

  const openNew = () => {
    setEditCand(null);
    setCandOpen(true);
  };

  return (
    <Card className="mb-8 border-0 shadow-lg overflow-hidden">
      <CardHeader className="bg-muted/40 border-b flex flex-row items-center justify-between p-6">
        <div>
          <CardTitle className="text-2xl font-serif">{category.name}</CardTitle>
        </div>
        <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive hover:text-white transition-colors" onClick={() => setDelCatOpen(true)}>
          <Trash2 className="w-5 h-5" />
        </Button>
      </CardHeader>
      <CardContent className="p-6 md:p-8">
        <div className="space-y-3 mb-6">
          {candidates?.map(c => (
            <CandidateItem key={c.id} candidate={c} onEdit={openEdit} onDelete={handleDeleteCandidate} />
          ))}
          {candidates?.length === 0 && (
            <div className="text-center p-10 border-2 border-dashed rounded-xl text-muted-foreground font-medium">
              No candidates added yet.
            </div>
          )}
        </div>
        <Button variant="outline" className="w-full border-dashed border-2 py-8 text-muted-foreground hover:text-primary hover:border-primary/50 text-lg font-bold" onClick={openNew}>
          <Plus className="w-6 h-6 mr-2" /> Add Candidate
        </Button>

        {candOpen && (
          <CandidateDialog 
            open={candOpen} 
            onOpenChange={setCandOpen} 
            categoryId={category.id} 
            initial={editCand} 
            onSuccess={() => {
              setCandOpen(false);
              queryClient.invalidateQueries({ queryKey: getListCandidatesQueryKey({ categoryId: category.id }) });
            }}
          />
        )}

        <Dialog open={delCatOpen} onOpenChange={setDelCatOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="text-destructive text-xl">Delete Category</DialogTitle>
              <DialogDescription className="text-base mt-2">
                Are you sure? This will permanently delete "<span className="font-bold">{category.name}</span>" and all its associated candidates.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-4 gap-2 sm:gap-0">
              <Button variant="outline" onClick={() => setDelCatOpen(false)}>Cancel</Button>
              <Button variant="destructive" onClick={handleDeleteCategory} disabled={deleteCategory.isPending}>Delete Forever</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

function CandidateDialog({ open, onOpenChange, categoryId, initial, onSuccess }: any) {
  const [name, setName] = useState(initial?.name || '');
  const [classSection, setClassSection] = useState(initial?.classSection || '');
  const [manifesto, setManifesto] = useState(initial?.manifesto || '');
  const [photoUrl, setPhotoUrl] = useState(initial?.photoUrl || null);
  const [partyLogoUrl, setPartyLogoUrl] = useState(initial?.partyLogoUrl || null);

  const createCandidate = useCreateCandidate();
  const updateCandidate = useUpdateCandidate();

  const handleSave = () => {
    if (!name || !classSection) return;
    // Zod schema uses .optional() which accepts string|undefined but NOT null.
    // State is initialised as null when no file is chosen, so convert to undefined.
    const payload = {
      name,
      classSection,
      manifesto: manifesto || undefined,
      photoUrl: photoUrl ?? undefined,
      partyLogoUrl: partyLogoUrl ?? undefined,
      categoryId,
    };
    
    if (initial?.id) {
      updateCandidate.mutate({ id: initial.id, data: payload }, {
        onSuccess: () => { toast.success("Candidate updated"); onSuccess(); }
      });
    } else {
      createCandidate.mutate({ data: payload }, {
        onSuccess: () => { toast.success("Candidate added"); onSuccess(); }
      });
    }
  };

  const isPending = createCandidate.isPending || updateCandidate.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-serif">{initial ? 'Edit Candidate' : 'Add Candidate'}</DialogTitle>
        </DialogHeader>
        <div className="py-6 space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 block">Name</label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Full Name" className="h-12" />
            </div>
            <div>
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 block">Class/Section</label>
              <Input value={classSection} onChange={e => setClassSection(e.target.value)} placeholder="e.g. 10-A" className="h-12" />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 block">Manifesto / Quote (Optional)</label>
            <Input value={manifesto} onChange={e => setManifesto(e.target.value)} placeholder="Short campaign message..." className="h-12" />
          </div>
          <div className="grid grid-cols-2 gap-6 pt-2">
            <div>
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 block">Photo (Optional)</label>
              <FileUpload endpoint="/api/uploads/candidate-photo" value={photoUrl} onChange={setPhotoUrl} label="Candidate Photo" />
            </div>
            <div>
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 block">Party Logo (Optional)</label>
              <FileUpload endpoint="/api/uploads/party-logo" value={partyLogoUrl} onChange={setPartyLogoUrl} label="Party Logo" />
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="lg" onClick={handleSave} disabled={!name || !classSection || isPending}>
            {isPending ? 'Saving...' : 'Save Candidate'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function ElectionDetail() {
  const [match, params] = useRoute('/admin/elections/:id');
  const id = parseInt(params?.id || "0");
  const queryClient = useQueryClient();

  const { data: election, isLoading: loadingElection } = useGetElection(id, { query: { queryKey: getGetElectionQueryKey(id), enabled: !!id } });
  const { data: categories } = useListCategories({ electionId: id }, { query: { queryKey: getListCategoriesQueryKey({ electionId: id }), enabled: !!id } });
  
  const updateElection = useUpdateElection();
  const createCategory = useCreateCategory();

  const [catName, setCatName] = useState('');
  const [addCatOpen, setAddCatOpen] = useState(false);

  if (loadingElection) return <AdminLayout><div className="p-12 text-center animate-pulse text-lg font-serif">Loading Election Data...</div></AdminLayout>;
  if (!election) return <AdminLayout><div className="p-12 text-center text-lg text-muted-foreground">Election not found.</div></AdminLayout>;

  const handleStatusChange = (val: string) => {
    updateElection.mutate({ id, data: { status: val as any } }, {
      onSuccess: () => {
        toast.success("Status updated");
        queryClient.invalidateQueries({ queryKey: getGetElectionQueryKey(id) });
      }
    });
  };

  const handleAddCategory = () => {
    if(!catName) return;
    createCategory.mutate({ data: { name: catName, electionId: id } }, {
      onSuccess: () => {
        toast.success("Category added");
        setCatName('');
        setAddCatOpen(false);
        queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey({ electionId: id }) });
      }
    });
  };

  return (
    <AdminLayout>
      <div className="mb-10">
        <Button variant="ghost" asChild className="mb-4 -ml-4 text-muted-foreground hover:text-foreground">
          <Link href="/admin/elections"><ArrowLeft className="w-4 h-4 mr-2"/> Back to Elections</Link>
        </Button>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-5xl font-serif font-bold text-foreground tracking-tight">{election.name}</h2>
            <p className="text-muted-foreground mt-3 text-lg">Setup ballot structure and manage candidates.</p>
          </div>
          <div className="bg-card border rounded-xl p-2 flex items-center shadow-sm self-start md:self-auto">
            <span className="text-sm font-bold px-4 uppercase tracking-widest text-muted-foreground">Status:</span>
            <Select value={election.status} onValueChange={handleStatusChange}>
              <SelectTrigger className="w-[180px] border-none shadow-none bg-muted rounded-md h-12 font-bold text-base">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft" className="font-medium">Draft (Setup)</SelectItem>
                <SelectItem value="active" className="font-medium text-green-600 focus:text-green-600">Active (Voting)</SelectItem>
                <SelectItem value="paused" className="font-medium text-orange-500 focus:text-orange-500">Paused</SelectItem>
                <SelectItem value="completed" className="font-medium text-primary focus:text-primary">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-6">
        <h3 className="text-2xl font-bold font-serif">Categories & Candidates</h3>
        <Button onClick={() => setAddCatOpen(true)} size="lg" className="gap-2 shadow-sm font-bold">
          <Plus className="w-5 h-5" /> Add Category
        </Button>
      </div>

      <div className="space-y-2">
        {categories?.map(cat => (
          <CategoryCard key={cat.id} category={cat} electionId={id} />
        ))}
        {categories?.length === 0 && (
          <div className="text-center p-20 border-2 border-dashed rounded-xl bg-muted/10">
            <p className="text-xl font-serif text-muted-foreground mb-4">No categories defined yet.</p>
            <Button variant="outline" onClick={() => setAddCatOpen(true)} className="font-bold">
              Create First Category
            </Button>
          </div>
        )}
      </div>

      <Dialog open={addCatOpen} onOpenChange={setAddCatOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl">Add Category</DialogTitle>
            <DialogDescription>Create a new position (e.g., President, Secretary) for the ballot.</DialogDescription>
          </DialogHeader>
          <div className="py-6">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 block">Category Name</label>
            <Input 
              value={catName} 
              onChange={e => setCatName(e.target.value)} 
              placeholder="e.g. Class President" 
              autoFocus 
              onKeyDown={e => e.key === 'Enter' && handleAddCategory()} 
              className="h-14 text-lg"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="lg" onClick={() => setAddCatOpen(false)}>Cancel</Button>
            <Button size="lg" onClick={handleAddCategory} disabled={!catName || createCategory.isPending}>Add Category</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

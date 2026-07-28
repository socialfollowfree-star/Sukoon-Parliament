import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { ShieldCheck } from 'lucide-react';
import { PinPad } from '@/components/PinPad';
import { useVerifyAdmin } from '@workspace/api-client-react';
import { toast } from 'sonner';

export default function AdminLogin() {
  const [pin, setPin] = useState('');
  const [, setLocation] = useLocation();
  const verifyAdmin = useVerifyAdmin();

  const handleSubmit = () => {
    if (pin.length !== 4) return;
    verifyAdmin.mutate(
      { data: { pin } },
      {
        onSuccess: (data: any) => {
          localStorage.setItem('adminToken', data.token);
          toast.success("Access Granted");
          setLocation('/admin/dashboard');
        },
        onError: () => {
          toast.error("Invalid PIN");
          setPin('');
        }
      }
    );
  };

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-card p-8 rounded-2xl shadow-xl border text-center">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
          <ShieldCheck className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-3xl font-serif font-bold text-foreground mb-2">Admin Access</h1>
        <p className="text-muted-foreground mb-10 text-lg">Enter your security PIN</p>
        
        <PinPad value={pin} onChange={setPin} onSubmit={handleSubmit} />
      </div>
    </div>
  );
}

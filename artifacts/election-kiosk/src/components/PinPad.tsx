import React from 'react';
import { Button } from './ui/button';
import { Delete } from 'lucide-react';

export function PinPad({ value, onChange, onSubmit }: { value: string, onChange: (v: string) => void, onSubmit: () => void }) {
  const handleNum = (n: number) => {
    if (value.length < 4) onChange(value + n.toString());
  };
  const handleDel = () => {
    onChange(value.slice(0, -1));
  };
  
  return (
    <div className="w-full max-w-[280px] mx-auto">
      <div className="flex justify-center gap-6 mb-8">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className={`w-4 h-4 rounded-full transition-colors ${i < value.length ? 'bg-primary' : 'bg-muted'}`} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
          <Button key={n} variant="outline" className="h-16 text-2xl font-serif rounded-xl border-2" onClick={() => handleNum(n)}>
            {n}
          </Button>
        ))}
        <div />
        <Button variant="outline" className="h-16 text-2xl font-serif rounded-xl border-2" onClick={() => handleNum(0)}>0</Button>
        <Button variant="ghost" className="h-16 rounded-xl hover:bg-destructive/10 hover:text-destructive" onClick={handleDel}>
          <Delete className="w-8 h-8" />
        </Button>
      </div>
      <Button 
        className="w-full mt-8 h-14 text-lg rounded-xl shadow-lg"
        disabled={value.length !== 4} 
        onClick={onSubmit}
      >
        Continue
      </Button>
    </div>
  );
}

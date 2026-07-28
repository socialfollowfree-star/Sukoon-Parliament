import React, { useState } from 'react';
import { Upload, X } from 'lucide-react';
import { Button } from './ui/button';

interface FileUploadProps {
  endpoint: '/api/uploads/candidate-photo' | '/api/uploads/party-logo';
  value?: string | null;
  onChange: (url: string | null) => void;
  label: string;
}

export function FileUpload({ endpoint, value, onChange, label }: FileUploadProps) {
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.url) {
        onChange(data.url);
      }
    } catch (err) {
      console.error('Upload failed', err);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="border-2 border-dashed rounded-lg p-4 text-center hover:bg-muted/50 transition-colors relative">
      {value ? (
        <div className="relative inline-block">
          <img src={value} alt={label} className="h-32 object-contain rounded-md" />
          <Button 
            variant="destructive" 
            size="icon" 
            className="absolute -top-3 -right-3 h-6 w-6 rounded-full"
            onClick={(e) => { e.preventDefault(); onChange(null); }}
          >
            <X className="w-3 h-3" />
          </Button>
        </div>
      ) : (
        <label className="cursor-pointer flex flex-col items-center justify-center gap-2 py-4">
          <Upload className="w-8 h-8 text-muted-foreground" />
          <span className="text-sm font-medium text-muted-foreground">
            {isUploading ? 'Uploading...' : `Upload ${label}`}
          </span>
          <input 
            type="file" 
            accept="image/*" 
            className="hidden" 
            onChange={handleUpload}
            disabled={isUploading}
          />
        </label>
      )}
    </div>
  );
}

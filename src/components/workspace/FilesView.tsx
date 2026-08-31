import { useState } from 'react';
import { useApp } from '@/stores/appStore';

export default function FilesView({ channelId }: { channelId: string }) {
  const { files, addFile, currentUser } = useApp();
  const channelFiles = files.filter(f => f.channelId === channelId);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState<{ file: File | null; type: string }>({ file: null, type: 'document' });

  const handleUpload = () => {
    if (!form.file) return;
    addFile({ channelId, file: form.file, uploadedBy: currentUser, type: form.type });
    setUploading(false);
    setForm({ file: null, type: 'document' });
  };

  const typeIcon = (type: string) => {
    switch (type) {
      case 'pdf': return '📄';
      case 'image': return '🖼️';
      default: return '📎';
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{channelFiles.length} Files</h2>
        <button onClick={() => setUploading(true)} className="btn-emerald rounded-md text-xs">Upload File</button>
      </div>

      {uploading && (
        <div className="content-card rounded-md p-5 mb-5">
          <div className="space-y-3">
            <input
              type="file"
              onChange={e => setForm(f => ({ ...f, file: e.target.files?.[0] || null }))}
              className="input-field"
            />
            <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="input-field">
              <option value="document">Document</option>
              <option value="pdf">PDF</option>
              <option value="image">Image</option>
            </select>
            <div className="flex gap-2">
              <button onClick={handleUpload} className="btn-emerald rounded-md text-xs">Upload</button>
              <button onClick={() => setUploading(false)} className="px-3 py-2 text-xs border border-border rounded-md hover:bg-secondary transition-colors">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {channelFiles.map(file => (
          <div key={file.id} className="content-card rounded-md p-4 flex items-center gap-3">
            <span className="text-lg">{typeIcon(file.type)}</span>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-medium truncate">{file.name}</h3>
              <p className="text-xs text-muted-foreground">{file.size} · {file.uploadedBy}</p>
            </div>
            <span className="text-xs text-muted-foreground">{file.uploadedAt}</span>
          </div>
        ))}
        {channelFiles.length === 0 && !uploading && (
          <p className="text-sm text-muted-foreground text-center py-8">No files uploaded yet.</p>
        )}
      </div>
    </div>
  );
}

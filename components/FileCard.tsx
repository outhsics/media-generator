'use client';

import { useState } from 'react';

export interface MediaFile {
  name: string;
  type: 'video' | 'audio';
  size: number;
  path: string;
  createdAt: Date;
}

interface FileCardProps {
  file: MediaFile;
  onDelete: (fileName: string, type: 'video' | 'audio') => void;
}

export default function FileCard({ file, onDelete }: FileCardProps) {
  const [deleting, setDeleting] = useState(false);

  const formatSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const handleDownload = () => {
    window.location.href = `/api/download?fileName=${encodeURIComponent(file.name)}&type=${file.type}`;
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);

    try {
      const response = await fetch(`/api/files?fileName=${encodeURIComponent(file.name)}&type=${file.type}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        onDelete(file.name, file.type);
      }
    } catch (error) {
      console.error('Delete error:', error);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-slate-600 transition-all group">
      <div className="flex items-center gap-4">
        <div className={`text-3xl ${file.type === 'video' ? 'text-blue-400' : 'text-purple-400'}`}>
          {file.type === 'video' ? '📹' : '🎵'}
        </div>
        <div>
          <div className="font-medium text-white">{file.name}</div>
          <div className="text-sm text-slate-400">{formatSize(file.size)}</div>
        </div>
      </div>
      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={handleDownload}
          className="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors"
          title="下载"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
        </button>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="p-2 bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors disabled:opacity-50"
          title="删除"
        >
          {deleting ? (
            <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

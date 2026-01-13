'use client';

import { useState, useEffect } from 'react';
import SizeSelector, { SizeSelection } from '@/components/SizeSelector';
import ProgressBar from '@/components/ProgressBar';
import FileCard, { MediaFile } from '@/components/FileCard';

export default function Home() {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentSelection, setCurrentSelection] = useState<SizeSelection | null>(null);

  // 加载文件列表
  const loadFiles = async () => {
    try {
      const response = await fetch('/api/files');
      const data = await response.json();
      setFiles(
        data.files.map((f: any) => ({
          ...f,
          createdAt: new Date(f.createdAt),
        }))
      );
    } catch (error) {
      console.error('Load files error:', error);
    }
  };

  useEffect(() => {
    loadFiles();
  }, []);

  // 生成文件
  const handleGenerate = async () => {
    if (!currentSelection || generating) return;

    setGenerating(true);
    setProgress(0);

    // 模拟进度更新
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 10;
      });
    }, 200);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(currentSelection),
      });

      clearInterval(progressInterval);
      setProgress(100);

      if (response.ok) {
        await loadFiles();
        setTimeout(() => {
          setGenerating(false);
          setProgress(0);
        }, 500);
      } else {
        setGenerating(false);
        setProgress(0);
        alert('生成失败');
      }
    } catch (error) {
      clearInterval(progressInterval);
      setGenerating(false);
      setProgress(0);
      alert('生成失败');
    }
  };

  // 删除文件
  const handleDelete = (fileName: string, type: 'video' | 'audio') => {
    setFiles(files.filter((f) => f.name !== fileName));
  };

  // 批量下载
  const handleBatchDownload = async () => {
    if (files.length === 0) return;

    try {
      const response = await fetch('/api/download/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileNames: files.map((f) => f.name) }),
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `media-files-${Date.now()}.zip`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Batch download error:', error);
      alert('批量下载失败');
    }
  };

  const videoFiles = files.filter((f) => f.type === 'video');
  const audioFiles = files.filter((f) => f.type === 'audio');

  return (
    <main className="min-h-screen p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-2">Media File Generator</h1>
          <p className="text-slate-400">音视频文件生成工具</p>
        </div>

        {/* Generate Panel */}
        <div className="bg-slate-800/70 backdrop-blur-sm rounded-2xl p-8 border border-slate-700 shadow-xl mb-8">
          <h2 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
            <span>⚙️</span> 生成配置
          </h2>
          <SizeSelector
            onSelectionChange={setCurrentSelection}
            disabled={generating}
          />

          {/* Generate Button */}
          <div className="mt-8 flex items-center justify-between">
            <div className="text-slate-400 text-sm">
              {currentSelection && (
                <>
                  将生成 <span className="text-white font-medium">{currentSelection.count}</span> 个
                  <span className="text-white font-medium ml-1">
                    {currentSelection.type === 'video' ? '视频' : '音频'}
                  </span>
                  文件，每个大小约
                  <span className="text-white font-medium ml-1">
                    {currentSelection.sizeMB >= 1024
                      ? `${(currentSelection.sizeMB / 1024).toFixed(2)} GB`
                      : `${currentSelection.sizeMB} MB`}
                  </span>
                </>
              )}
            </div>
            <button
              onClick={handleGenerate}
              disabled={!currentSelection || generating}
              className={`px-8 py-3 rounded-xl font-semibold text-white transition-all ${
                !currentSelection || generating
                  ? 'bg-slate-700 cursor-not-allowed'
                  : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 shadow-lg hover:shadow-xl'
              }`}
            >
              {generating ? '生成中...' : '开始生成'}
            </button>
          </div>

          {/* Progress Bar */}
          {generating && (
            <div className="mt-6">
              <ProgressBar progress={progress} color="blue" />
            </div>
          )}
        </div>

        {/* Generated Files */}
        <div className="bg-slate-800/70 backdrop-blur-sm rounded-2xl p-8 border border-slate-700 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <span>📁</span> 已生成文件
              <span className="text-sm font-normal text-slate-400">
                ({files.length} 个文件)
              </span>
            </h2>
            {files.length > 0 && (
              <button
                onClick={handleBatchDownload}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                打包下载全部
              </button>
            )}
          </div>

          {files.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <div className="text-6xl mb-4">📭</div>
              <p>还没有生成任何文件</p>
              <p className="text-sm mt-2">使用上方配置面板开始生成</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Videos */}
              {videoFiles.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-slate-400 mb-3 flex items-center gap-2">
                    <span>📹</span> 视频文件 ({videoFiles.length})
                  </h3>
                  <div className="space-y-2">
                    {videoFiles.map((file) => (
                      <FileCard key={file.name} file={file} onDelete={handleDelete} />
                    ))}
                  </div>
                </div>
              )}

              {/* Audios */}
              {audioFiles.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-slate-400 mb-3 flex items-center gap-2">
                    <span>🎵</span> 音频文件 ({audioFiles.length})
                  </h3>
                  <div className="space-y-2">
                    {audioFiles.map((file) => (
                      <FileCard key={file.name} file={file} onDelete={handleDelete} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-slate-500 text-sm">
          使用 ffmpeg 生成可播放的黑屏/静音媒体文件
        </div>
      </div>
    </main>
  );
}

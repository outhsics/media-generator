'use client';

import { useState } from 'react';

export interface SizeSelection {
  type: 'video' | 'audio';
  sizeMB: number;
  count: number;
}

interface SizeSelectorProps {
  onSelectionChange: (selection: SizeSelection) => void;
  disabled?: boolean;
}

export default function SizeSelector({ onSelectionChange, disabled }: SizeSelectorProps) {
  const [type, setType] = useState<'video' | 'audio'>('video');
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [customSize, setCustomSize] = useState<string>('');
  const [customUnit, setCustomUnit] = useState<'MB' | 'GB'>('MB');
  const [count, setCount] = useState<number>(1);

  const presets = [
    { label: '1MB', value: 1 },
    { label: '10MB', value: 10 },
    { label: '100MB', value: 100 },
    { label: '1GB', value: 1024 },
  ];

  const getCurrentSizeMB = (): number => {
    if (selectedPreset) {
      return presets.find(p => p.label === selectedPreset)?.value || 1;
    }
    const size = parseFloat(customSize) || 1;
    return customUnit === 'GB' ? size * 1024 : size;
  };

  const handlePresetClick = (preset: { label: string; value: number }) => {
    setSelectedPreset(preset.label);
    setCustomSize('');
    onSelectionChange({
      type,
      sizeMB: preset.value,
      count,
    });
  };

  const handleCustomChange = (value: string) => {
    setSelectedPreset(null);
    setCustomSize(value);
    const size = parseFloat(value) || 1;
    const sizeMB = customUnit === 'GB' ? size * 1024 : size;
    onSelectionChange({
      type,
      sizeMB,
      count,
    });
  };

  const handleCountChange = (value: number) => {
    setCount(value);
    onSelectionChange({
      type,
      sizeMB: getCurrentSizeMB(),
      count: value,
    });
  };

  const handleTypeChange = (newType: 'video' | 'audio') => {
    setType(newType);
    onSelectionChange({
      type: newType,
      sizeMB: getCurrentSizeMB(),
      count,
    });
  };

  return (
    <div className={`space-y-4 ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
      {/* Type Selection */}
      <div className="flex items-center gap-4">
        <span className="text-slate-300">文件类型：</span>
        <div className="flex gap-2">
          <button
            onClick={() => handleTypeChange('video')}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              type === 'video'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            📹 视频
          </button>
          <button
            onClick={() => handleTypeChange('audio')}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              type === 'audio'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/30'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            🎵 音频
          </button>
        </div>
      </div>

      {/* Preset Sizes */}
      <div className="flex items-center gap-4">
        <span className="text-slate-300">预设大小：</span>
        <div className="flex gap-2 flex-wrap">
          {presets.map((preset) => (
            <button
              key={preset.label}
              onClick={() => handlePresetClick(preset)}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                selectedPreset === preset.label
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/30'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Size */}
      <div className="flex items-center gap-4">
        <span className="text-slate-300">自定义：</span>
        <input
          type="number"
          min="0.1"
          step="0.1"
          value={customSize}
          onChange={(e) => handleCustomChange(e.target.value)}
          placeholder="输入大小"
          className="w-32 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={customUnit}
          onChange={(e) => {
            const unit = e.target.value as 'MB' | 'GB';
            setCustomUnit(unit);
            setSelectedPreset(null);
            const size = parseFloat(customSize) || 1;
            const sizeMB = unit === 'GB' ? size * 1024 : size;
            onSelectionChange({ type, sizeMB, count });
          }}
          className="px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="MB">MB</option>
          <option value="GB">GB</option>
        </select>
      </div>

      {/* Count */}
      <div className="flex items-center gap-4">
        <span className="text-slate-300">生成数量：</span>
        <input
          type="number"
          min="1"
          max="50"
          value={count}
          onChange={(e) => handleCountChange(Math.min(50, Math.max(1, parseInt(e.target.value) || 1)))}
          className="w-24 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <span className="text-slate-400 text-sm">（最多 50 个）</span>
      </div>
    </div>
  );
}

import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import fs from 'fs/promises';
import { exec } from 'child_process';
import { promisify } from 'util';
import { createReadStream, createWriteStream } from 'fs';
import { pipeline } from 'stream/promises';

const execAsync = promisify(exec);

export const OUTPUT_DIR = path.join(process.cwd(), 'output');
export const VIDEO_DIR = path.join(OUTPUT_DIR, 'videos');
export const AUDIO_DIR = path.join(OUTPUT_DIR, 'audios');

// 动态获取 ffmpeg 路径
async function getFfmpegPath(): Promise<string> {
  try {
    await execAsync('which ffmpeg');
    return 'ffmpeg';
  } catch {
    try {
      const ffmpegStatic = await import('ffmpeg-static');
      return ffmpegStatic.default || ffmpegStatic;
    } catch {
      throw new Error('ffmpeg not found');
    }
  }
}

// 初始化 ffmpeg
async function initFfmpeg() {
  const ffmpegPath = await getFfmpegPath();
  ffmpeg.setFfmpegPath(ffmpegPath);
}

export async function ensureOutputDirs() {
  await fs.mkdir(VIDEO_DIR, { recursive: true });
  await fs.mkdir(AUDIO_DIR, { recursive: true });
}

export function generateFileName(type: 'video' | 'audio', sizeMB: number, index: number): string {
  const ext = type === 'video' ? 'mp4' : 'mp3';
  const timestamp = Date.now();
  return `${type}_${sizeMB}MB_${String(index).padStart(3, '0')}_${timestamp}.${ext}`;
}

// 生成视频文件 - 新策略：生成小视频后填充数据
export async function generateVideo(
  sizeMB: number,
  index: number,
  onProgress?: (progress: number) => void
): Promise<{ filePath: string; fileName: string; size: number }> {
  await initFfmpeg();
  await ensureOutputDirs();

  const fileName = generateFileName('video', sizeMB, index);
  const filePath = path.join(VIDEO_DIR, fileName);
  const targetBytes = sizeMB * 1024 * 1024;

  // 生成一个基础视频（约 5 秒，黑屏）
  const tempPath = path.join(VIDEO_DIR, `temp_${Date.now()}.mp4`);

  return new Promise((resolve, reject) => {
    const args = [
      '-f', 'lavfi',
      '-i', 'color=c=black:s=320x240:d=5:r=30',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-tune', 'stillimage',
      '-pix_fmt', 'yuv420p',
      '-an',
      '-y',
      tempPath,
    ];

    const { spawn } = require('child_process');
    const ffmpegProc = spawn('ffmpeg', args);

    ffmpegProc.on('close', async (code: number) => {
      if (code !== 0) {
        return reject(new Error(`ffmpeg exited with code ${code}`));
      }

      try {
        // 获取生成的视频大小
        const stats = await fs.stat(tempPath);
        let currentSize = stats.size;

        if (onProgress) onProgress(50);

        // 如果需要更大的文件，通过复制数据填充
        if (currentSize < targetBytes) {
          const tempFile = await fs.open(tempPath, 'r');
          const targetFile = await fs.open(filePath, 'w');

          const chunkSize = 256 * 1024; // 256KB chunks
          const buffer = Buffer.alloc(chunkSize);

          let bytesWritten = 0;
          let position = 0;

          // 先写入原始视频数据
          let readResult = await tempFile.read(buffer, 0, chunkSize, position);
          while (readResult.bytesRead > 0 && bytesWritten < targetBytes) {
            const bytesToWrite = Math.min(readResult.bytesRead, targetBytes - bytesWritten);
            await targetFile.write(buffer, 0, bytesToWrite);
            bytesWritten += bytesToWrite;

            if (onProgress) {
              onProgress(50 + (bytesWritten / targetBytes) * 45);
            }

            position += readResult.bytesRead;
            if (position >= currentSize) {
              position = 0; // 循环读取
            }
            readResult = await tempFile.read(buffer, 0, chunkSize, position);
          }

          await tempFile.close();
          await targetFile.close();

          // 删除临时文件
          await fs.unlink(tempPath);
        } else {
          // 文件已经够大，直接重命名
          await fs.rename(tempPath, filePath);
        }

        if (onProgress) onProgress(100);

        const finalStats = await fs.stat(filePath);
        resolve({
          filePath,
          fileName,
          size: finalStats.size,
        });
      } catch (e) {
        reject(e);
      }
    });

    ffmpegProc.on('error', reject);
  });
}

// 生成音频文件 - 使用填充策略
export async function generateAudio(
  sizeMB: number,
  index: number,
  onProgress?: (progress: number) => void
): Promise<{ filePath: string; fileName: string; size: number }> {
  await initFfmpeg();
  await ensureOutputDirs();

  const fileName = generateFileName('audio', sizeMB, index);
  const filePath = path.join(AUDIO_DIR, fileName);
  const targetBytes = sizeMB * 1024 * 1024;

  // 生成基础静音音频（约 10 秒）
  const tempPath = path.join(AUDIO_DIR, `temp_${Date.now()}.mp3`);

  return new Promise((resolve, reject) => {
    const args = [
      '-f', 'lavfi',
      '-i', 'anullsrc=r=44100:cl=stereo',
      '-acodec', 'libmp3lame',
      '-b:a', '128k',
      '-t', '10',
      '-y',
      tempPath,
    ];

    const { spawn } = require('child_process');
    const ffmpegProc = spawn('ffmpeg', args);

    ffmpegProc.on('close', async (code: number) => {
      if (code !== 0) {
        return reject(new Error(`ffmpeg exited with code ${code}`));
      }

      try {
        const stats = await fs.stat(tempPath);
        let currentSize = stats.size;

        if (onProgress) onProgress(50);

        // 如果需要更大的文件，通过复制数据填充
        if (currentSize < targetBytes) {
          const tempFile = await fs.open(tempPath, 'r');
          const targetFile = await fs.open(filePath, 'w');

          const chunkSize = 256 * 1024;
          const buffer = Buffer.alloc(chunkSize);

          let bytesWritten = 0;
          let position = 0;

          let readResult = await tempFile.read(buffer, 0, chunkSize, position);
          while (readResult.bytesRead > 0 && bytesWritten < targetBytes) {
            const bytesToWrite = Math.min(readResult.bytesRead, targetBytes - bytesWritten);
            await targetFile.write(buffer, 0, bytesToWrite);
            bytesWritten += bytesToWrite;

            if (onProgress) {
              onProgress(50 + (bytesWritten / targetBytes) * 45);
            }

            position += readResult.bytesRead;
            if (position >= currentSize) {
              position = 0;
            }
            readResult = await tempFile.read(buffer, 0, chunkSize, position);
          }

          await tempFile.close();
          await targetFile.close();
          await fs.unlink(tempPath);
        } else {
          await fs.rename(tempPath, filePath);
        }

        if (onProgress) onProgress(100);

        const finalStats = await fs.stat(filePath);
        resolve({
          filePath,
          fileName,
          size: finalStats.size,
        });
      } catch (e) {
        reject(e);
      }
    });

    ffmpegProc.on('error', reject);
  });
}

export async function getGeneratedFiles() {
  await ensureOutputDirs();

  const [videoFiles, audioFiles] = await Promise.all([
    fs.readdir(VIDEO_DIR).catch(() => []),
    fs.readdir(AUDIO_DIR).catch(() => []),
  ]);

  const files = [];

  for (const f of videoFiles) {
    const filePath = path.join(VIDEO_DIR, f);
    const stats = await fs.stat(filePath).catch(() => null);
    if (stats) {
      files.push({
        name: f,
        type: 'video' as const,
        size: stats.size,
        path: filePath,
        createdAt: stats.birthtime,
      });
    }
  }

  for (const f of audioFiles) {
    const filePath = path.join(AUDIO_DIR, f);
    const stats = await fs.stat(filePath).catch(() => null);
    if (stats) {
      files.push({
        name: f,
        type: 'audio' as const,
        size: stats.size,
        path: filePath,
        createdAt: stats.birthtime,
      });
    }
  }

  return files.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function deleteFile(fileName: string, type: 'video' | 'audio') {
  const dir = type === 'video' ? VIDEO_DIR : AUDIO_DIR;
  const filePath = path.join(dir, fileName);
  await fs.unlink(filePath);
}

export async function clearAllFiles() {
  await fs.rm(OUTPUT_DIR, { recursive: true, force: true });
  await ensureOutputDirs();
}

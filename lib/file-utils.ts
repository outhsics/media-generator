import archiver from 'archiver';
import path from 'path';
import fs from 'fs/promises';
import { VIDEO_DIR, AUDIO_DIR, ensureOutputDirs } from './ffmpeg';

// 创建 ZIP 打包下载
export async function createZipArchive(fileNames: string[]): Promise<Buffer> {
  await ensureOutputDirs();

  return new Promise(async (resolve, reject) => {
    const chunks: Buffer[] = [];

    const archive = archiver('zip', {
      zlib: { level: 9 },
    });

    archive.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    archive.on('error', reject);
    archive.on('end', () => resolve(Buffer.concat(chunks)));

    // 添加文件到压缩包
    for (const fileName of fileNames) {
      let filePath: string;
      let relativePath: string;

      if (fileName.endsWith('.mp4')) {
        filePath = path.join(VIDEO_DIR, fileName);
        relativePath = `videos/${fileName}`;
      } else {
        filePath = path.join(AUDIO_DIR, fileName);
        relativePath = `audios/${fileName}`;
      }

      try {
        await fs.access(filePath);
        archive.file(filePath, { name: relativePath });
      } catch {
        // 文件不存在，跳过
      }
    }

    archive.finalize();
  });
}

// 验证文件是否存在
export async function fileExists(fileName: string, type: 'video' | 'audio'): Promise<boolean> {
  const dir = type === 'video' ? VIDEO_DIR : AUDIO_DIR;
  const filePath = path.join(dir, fileName);
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

// 获取文件统计信息
export async function getFileStats(fileName: string, type: 'video' | 'audio') {
  const dir = type === 'video' ? VIDEO_DIR : AUDIO_DIR;
  const filePath = path.join(dir, fileName);
  return fs.stat(filePath);
}

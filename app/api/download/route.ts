import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';
import { VIDEO_DIR, AUDIO_DIR } from '@/lib/ffmpeg';
import { fileExists } from '@/lib/file-utils';

// 下载单个文件
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const fileName = searchParams.get('fileName');
    const type = searchParams.get('type') as 'video' | 'audio' | null;
    const zip = searchParams.get('zip') === 'true';

    if (!fileName || !type) {
      return NextResponse.json(
        { error: 'Missing fileName or type parameter' },
        { status: 400 }
      );
    }

    const dir = type === 'video' ? VIDEO_DIR : AUDIO_DIR;
    const filePath = path.join(dir, fileName);

    const exists = await fileExists(fileName, type);
    if (!exists) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    const file = await readFile(filePath);

    // 设置正确的 Content-Type
    const contentType = type === 'video' ? 'video/mp4' : 'audio/mpeg';

    return new NextResponse(file, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    });
  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json(
      { error: 'Failed to download file' },
      { status: 500 }
    );
  }
}

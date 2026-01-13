import { NextRequest, NextResponse } from 'next/server';
import { getGeneratedFiles } from '@/lib/ffmpeg';
import { createZipArchive } from '@/lib/file-utils';

// 批量打包下载
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { fileNames } = body;

    if (!Array.isArray(fileNames) || fileNames.length === 0) {
      return NextResponse.json(
        { error: 'No files specified' },
        { status: 400 }
      );
    }

    // 创建 ZIP
    const zipBuffer = await createZipArchive(fileNames);

    return new NextResponse(zipBuffer, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="media-files-${Date.now()}.zip"`,
      },
    });
  } catch (error) {
    console.error('Batch download error:', error);
    return NextResponse.json(
      { error: 'Failed to create zip archive' },
      { status: 500 }
    );
  }
}

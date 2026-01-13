import { NextRequest, NextResponse } from 'next/server';
import { getGeneratedFiles, deleteFile, clearAllFiles } from '@/lib/ffmpeg';

// 获取所有文件列表
export async function GET() {
  try {
    const files = await getGeneratedFiles();
    return NextResponse.json({ files });
  } catch (error) {
    console.error('Get files error:', error);
    return NextResponse.json(
      { error: 'Failed to get files' },
      { status: 500 }
    );
  }
}

// 删除文件或清空所有
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const fileName = searchParams.get('fileName');
    const type = searchParams.get('type') as 'video' | 'audio' | null;
    const clearAll = searchParams.get('clearAll') === 'true';

    if (clearAll) {
      await clearAllFiles();
      return NextResponse.json({ success: true });
    }

    if (!fileName || !type) {
      return NextResponse.json(
        { error: 'Missing fileName or type parameter' },
        { status: 400 }
      );
    }

    await deleteFile(fileName, type);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete file' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { generateVideo, generateAudio, getGeneratedFiles } from '@/lib/ffmpeg';

// 生成单个文件
async function generateFile(
  type: 'video' | 'audio',
  sizeMB: number,
  index: number
): Promise<{ type: 'video' | 'audio'; fileName: string; size: number; progress: number }> {
  return new Promise((resolve, reject) => {
    const generator = type === 'video' ? generateVideo : generateAudio;

    generator(sizeMB, index, (progress) => {
      // 这里可以发送 SSE 事件更新进度
    })
      .then((result) => {
        resolve({
          type,
          fileName: result.fileName,
          size: result.size,
          progress: 100,
        });
      })
      .catch(reject);
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, sizeMB, count } = body;

    if (!type || !sizeMB || !count) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    if (!['video', 'audio'].includes(type)) {
      return NextResponse.json({ error: 'Invalid type. Must be video or audio' }, { status: 400 });
    }

    if (typeof sizeMB !== 'number' || sizeMB <= 0) {
      return NextResponse.json({ error: 'Invalid size' }, { status: 400 });
    }

    if (typeof count !== 'number' || count <= 0 || count > 50) {
      return NextResponse.json({ error: 'Invalid count. Must be between 1 and 50' }, { status: 400 });
    }

    // 生成文件
    const results = [];
    for (let i = 0; i < count; i++) {
      const result = await generateFile(type, sizeMB, i + 1);
      results.push(result);
    }

    // 返回所有生成的文件
    return NextResponse.json({
      success: true,
      files: results,
      allFiles: await getGeneratedFiles(),
    });
  } catch (error) {
    console.error('Generate error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate files' },
      { status: 500 }
    );
  }
}

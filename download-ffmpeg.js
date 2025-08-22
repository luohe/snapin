import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FFMPEG_VERSION = '0.12.10';
const BASE_URL = `https://unpkg.com/@ffmpeg/core@${FFMPEG_VERSION}/dist/umd`;

const files = [
  'ffmpeg-core.js',
  'ffmpeg-core.wasm',
  'ffmpeg-worker.js'
];

const publicDir = path.join(__dirname, 'public');

// 确保public目录存在
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

function downloadFile(url, filename) {
  return new Promise((resolve, reject) => {
    const filepath = path.join(publicDir, filename);
    const file = fs.createWriteStream(filepath);
    
    https.get(url, (response) => {
      if (response.statusCode === 200) {
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          console.log(`✅ Downloaded: ${filename}`);
          resolve();
        });
      } else {
        reject(new Error(`Failed to download ${filename}: ${response.statusCode}`));
      }
    }).on('error', (err) => {
      fs.unlink(filepath, () => {}); // 删除不完整的文件
      reject(err);
    });
  });
}

async function downloadFFmpegFiles() {
  console.log('🚀 Starting FFmpeg core files download...');
  
  for (const file of files) {
    const url = `${BASE_URL}/${file}`;
    try {
      await downloadFile(url, file);
    } catch (error) {
      console.error(`❌ Error downloading ${file}:`, error.message);
    }
  }
  
  console.log('✨ FFmpeg core files download completed!');
}

downloadFFmpegFiles();

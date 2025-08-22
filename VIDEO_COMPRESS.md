# 视频压缩功能说明

本项目使用 FFmpeg.js 实现客户端视频压缩功能，支持视频信息检测和自定义压缩设置。

## 功能特性

### 视频信息检测
- **分辨率检测**: 自动检测视频的宽度和高度
- **帧率检测**: 检测视频的帧率 (fps)
- **音频信息**: 检测音频声道数、采样率、编码格式
- **视频编码**: 检测视频编码格式
- **时长检测**: 精确检测视频时长
- **比特率检测**: 检测视频比特率

### 压缩设置
- **分辨率选择**: 支持 1080p、720p、480p、360p
- **帧率设置**: 支持 24、25、30、60 fps
- **视频比特率**: 支持 1000k、2000k、4000k、8000k
- **音频比特率**: 固定为 96 kbps

## 技术实现

### FFmpeg.js 集成
```javascript
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

// 初始化 FFmpeg
const ffmpeg = new FFmpeg();
await ffmpeg.load({
  coreURL: await toBlobURL('/ffmpeg-core.js', 'text/javascript'),
  wasmURL: await toBlobURL('/ffmpeg-core.wasm', 'application/wasm'),
});
```

### 视频信息解析
使用正则表达式解析 FFmpeg 输出：
```javascript
// 解析分辨率
const resolutionMatch = line.match(/(\d{2,4})x(\d{2,4})/);

// 解析帧率
const fpsMatch = line.match(/(\d+(?:\.\d+)?)\s*fps/);

// 解析音频信息
const channelsMatch = line.match(/(\d+)\s*channels/);
```

### 压缩命令
```javascript
const command = [
  '-i', 'input.mp4',
  '-c:v', 'libx264',        // 视频编码器
  '-preset', 'medium',       // 压缩预设
  '-crf', '23',             // 质量参数
  '-s', `${width}x${height}`, // 分辨率
  '-r', fps.toString(),     // 帧率
  '-b:v', videoBitrate,     // 视频比特率
  '-c:a', 'aac',            // 音频编码器
  '-b:a', '96k',            // 音频比特率
  '-movflags', '+faststart', // 优化网络播放
  'output.mp4'
];
```

## 使用流程

1. **选择视频文件**: 支持常见视频格式 (MP4, AVI, MOV 等)
2. **自动分析**: 系统自动检测视频信息
3. **设置参数**: 根据需要调整压缩参数
4. **开始压缩**: 点击压缩按钮开始处理
5. **下载结果**: 压缩完成后下载处理后的视频

## 支持的视频格式

### 输入格式
- MP4 (H.264, H.265)
- AVI
- MOV
- MKV
- WebM
- FLV
- 其他 FFmpeg 支持的格式

### 输出格式
- MP4 (H.264 + AAC)

## 性能优化

- **WebAssembly**: 使用 WASM 版本的 FFmpeg
- **进度显示**: 实时显示压缩进度
- **错误处理**: 完善的错误提示和处理
- **内存管理**: 及时释放临时文件

## 浏览器兼容性

- Chrome 67+
- Firefox 60+
- Safari 11.1+
- Edge 79+

## 注意事项

1. **文件大小**: 建议输入文件不超过 500MB
2. **处理时间**: 压缩时间取决于视频长度和复杂度
3. **浏览器限制**: 某些浏览器可能限制大文件处理
4. **内存使用**: 处理大文件时注意内存使用情况

## 故障排除

### 常见问题

1. **FFmpeg 加载失败**
   - 检查网络连接
   - 确认 ffmpeg-core.js 和 ffmpeg-core.wasm 文件存在

2. **视频分析失败**
   - 检查视频文件格式是否支持
   - 确认文件没有损坏

3. **压缩失败**
   - 检查视频参数设置
   - 确认有足够的内存空间

### 调试信息
打开浏览器开发者工具查看控制台输出，包含详细的错误信息。



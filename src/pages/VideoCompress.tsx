import React, { useState, useRef, useCallback } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import coreURL from "@ffmpeg/core?url";
import wasmURL from "@ffmpeg/core/wasm?url";
import { fetchFile } from '@ffmpeg/util';
import {
  Card,
  Upload,
  Button,
  Progress,
  Row,
  Col,
  Descriptions,
  Select,
  InputNumber,
  Slider,
  Radio,
  Divider,
  Alert,
  Spin,
  Space,
  Typography,
  Tag,
  Statistic,
  Collapse,
  message
} from 'antd';
import {
  UploadOutlined,
  VideoCameraOutlined,
  SettingOutlined,
  PlayCircleOutlined,
  DownloadOutlined,
  InfoCircleOutlined,
  FileTextOutlined,
  AudioOutlined
} from '@ant-design/icons';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { Panel } = Collapse;

function VideoCompress() {
  // 防抖函数
  const debounce = (func, wait) => {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  };
  const [selectedFile, setSelectedFile] = useState(null);
  const [videoInfo, setVideoInfo] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressionSettings, setCompressionSettings] = useState({
    resolution: '1080p',
    fps: 30,
    audioBitrate: 96,
    codec: 'h264',
    quality: 'constant',
    rf: 23,
    preset: 'medium',
    tune: 'none',
    profile: 'main',
    level: '4.0',
    colorRange: 'limited'
  });
  const [progress, setProgress] = useState(0);
  const [outputUrl, setOutputUrl] = useState(null);
  const [analysisError, setAnalysisError] = useState(null);
  const [compressionHistory, setCompressionHistory] = useState([]);
  
  const ffmpegRef = useRef(new FFmpeg());
  const videoRef = useRef(null);

  // 初始化FFmpeg
  const initFFmpeg = async () => {
    const ffmpeg = ffmpegRef.current;
    if (!ffmpeg.loaded) {
      try {
        await ffmpeg.load({
          coreURL,
          wasmURL,
        });
      } catch (error) {
        console.error('FFmpeg加载失败:', error);
        message.error('FFmpeg加载失败，请检查网络连接后重试');
        throw new Error('FFmpeg初始化失败');
      }
    }
  };

  // 处理文件上传
  const handleFileUpload = async (info) => {
    const file = info.file;
    if (file && file.type === 'video/mp4') {
      setSelectedFile(file);
      setVideoInfo(null);
      setOutputUrl(null);
      setProgress(0);
      setAnalysisError(null);
      
      // 创建视频预览
      const url = URL.createObjectURL(file);
      if (videoRef.current) {
        videoRef.current.src = url;
      }
      
      // 分析视频信息（带防抖处理）
      debouncedAnalyzeVideo(file);
    }
  };
  
  // 防抖处理的视频分析函数
  const debouncedAnalyzeVideo = useCallback(
    debounce((file) => {
      analyzeVideo(file);
    }, 500),
    []
  );

  // 解析FFmpeg输出获取视频信息
  const parseFFmpegOutput = (output) => {
    const lines = output.split('\n');
    const info = {
      width: 0,
      height: 0,
      fps: 0,
      duration: 0,
      hasAudio: false,
      audioChannels: 0,
      audioSampleRate: 0,
      videoCodec: '',
      audioCodec: '',
      bitrate: 0,
      colorSpace: 'SDR (8-bit 4:2:0, 1-1-1)',
      fileId: generateFileId()
    };

    for (const line of lines) {
      // 解析视频流信息
      if (line.includes('Video:')) {
        const videoMatch = line.match(/Video:\s*([^,]+)/);
        if (videoMatch) info.videoCodec = videoMatch[1].trim();
        
        const resolutionMatch = line.match(/(\d{2,4})x(\d{2,4})/);
        if (resolutionMatch) {
          info.width = parseInt(resolutionMatch[1]);
          info.height = parseInt(resolutionMatch[2]);
        }
        
        const fpsMatch = line.match(/(\d+(?:\.\d+)?)\s*fps/);
        if (fpsMatch) {
          info.fps = parseFloat(fpsMatch[1]);
        }
      }
      
      // 解析音频流信息
      if (line.includes('Audio:')) {
        info.hasAudio = true;
        const audioMatch = line.match(/Audio:\s*([^,]+)/);
        if (audioMatch) info.audioCodec = audioMatch[1].trim();
        
        const channelsMatch = line.match(/(\d+)\s*channels/);
        if (channelsMatch) {
          info.audioChannels = parseInt(channelsMatch[1]);
        }
        
        const sampleRateMatch = line.match(/(\d+)\s*Hz/);
        if (sampleRateMatch) {
          info.audioSampleRate = parseInt(sampleRateMatch[1]);
        }
      }
      
      // 解析时长
      if (line.includes('Duration:')) {
        const durationMatch = line.match(/Duration:\s*(\d{2}):(\d{2}):(\d{2})\.(\d{2})/);
        if (durationMatch) {
          const hours = parseInt(durationMatch[1]);
          const minutes = parseInt(durationMatch[2]);
          const seconds = parseInt(durationMatch[3]);
          const centiseconds = parseInt(durationMatch[4]);
          info.duration = hours * 3600 + minutes * 60 + seconds + centiseconds / 100;
        }
      }
      
      // 解析比特率
      if (line.includes('bitrate:')) {
        const bitrateMatch = line.match(/bitrate:\s*(\d+)\s*kb\/s/);
        if (bitrateMatch) {
          info.bitrate = parseInt(bitrateMatch[1]);
        }
      }
    }

    return info;
  };

  // 生成文件ID
  const generateFileId = () => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  };

  // 分析视频信息
  const analyzeVideo = async (file) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    
    try {
      await initFFmpeg();
      const ffmpeg = ffmpegRef.current;
      
      // 写入文件到FFmpeg
      await ffmpeg.writeFile('input.mp4', await fetchFile(file));
      
      // 获取视频信息
      let output = '';
      ffmpeg.on('log', ({ message }) => {
        output += message + '\n';
      });
      
      await ffmpeg.exec([
        '-i', 'input.mp4',
        '-f', 'null',
        '-'
      ]);
      
      // 解析输出信息
      const info = parseFFmpegOutput(output);
      
      // 如果FFmpeg解析失败，使用HTML5 video元素作为备选
      if (!info.width || !info.height) {
        const video = document.createElement('video');
        video.src = URL.createObjectURL(file);
        
        await new Promise((resolve) => {
          video.onloadedmetadata = () => {
            info.width = video.videoWidth;
            info.height = video.videoHeight;
            info.duration = video.duration;
            resolve();
          };
          video.onerror = resolve;
        });
      }
      
      // 设置默认值
      if (!info.fps) info.fps = 30;
      if (!info.hasAudio) {
        info.hasAudio = false;
        info.audioChannels = 0;
        info.audioSampleRate = 0;
      }
      
      setVideoInfo(info);
      
      // 根据检测到的信息设置默认压缩参数
      setCompressionSettings(prev => ({
        ...prev,
        resolution: getResolutionFromDimensions(info.width, info.height),
        fps: info.fps
      }));
      
    } catch (error) {
      console.error('分析视频时出错:', error);
      setAnalysisError('视频分析失败，请检查文件格式是否正确');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 根据尺寸获取分辨率
  const getResolutionFromDimensions = (width, height) => {
    if (width >= 1920 && height >= 1080) return '1080p';
    if (width >= 1280 && height >= 720) return '720p';
    if (width >= 854 && height >= 480) return '480p';
    return '360p';
  };

  // 获取分辨率尺寸
  const getResolutionDimensions = (resolution) => {
    const dimensions = {
      '1080p': { width: 1920, height: 1080 },
      '720p': { width: 1280, height: 720 },
      '480p': { width: 854, height: 480 },
      '360p': { width: 640, height: 360 }
    };
    return dimensions[resolution] || dimensions['1080p'];
  };

  // 格式化时长
  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 构建FFmpeg命令参数
  const buildFFmpegArgs = (settings, width, height) => {
    return [
      '-i', 'input.mp4',
      '-c:v', 'libx264',
      '-crf', settings.rf.toString(),
      '-preset', settings.preset,
      '-vf', `scale=${width}:${height}`,
      '-r', settings.fps.toString(),
      '-c:a', 'aac',
      '-ar', '44100',
      '-b:a', '96k',
      'output.mp4'
    ];
  };

  // 处理压缩
  const handleCompress = async () => {
    if (!selectedFile || !videoInfo) return;
    
    setIsCompressing(true);
    setProgress(0);
    setOutputUrl(null);
    
    try {
      const ffmpeg = ffmpegRef.current;
      await initFFmpeg();
      
      // 写入文件到FFmpeg虚拟文件系统
      await ffmpeg.writeFile('input.mp4', await fetchFile(selectedFile));
      
      // 构建FFmpeg命令
      const { width, height } = getResolutionDimensions(compressionSettings.resolution);
      const ffmpegArgs = buildFFmpegArgs(compressionSettings, width, height);
      
      // 执行压缩
      await ffmpeg.exec(ffmpegArgs, {
        progress: (progress) => {
          // 检查是否已取消
          if (!isCompressing) {
            throw new Error('压缩已取消');
          }
          const percentage = Math.round(progress.ratio * 100);
          setProgress(percentage);
        }
      });
      
      // 读取输出文件
      const outputData = await ffmpeg.readFile('output.mp4');
      
      // 创建下载链接
      const blob = new Blob([outputData], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      setOutputUrl(url);
      
      // 添加到压缩历史
      const historyItem = {
        id: Date.now(),
        fileName: selectedFile.name,
        originalSize: selectedFile.size,
        compressedSize: blob.size,
        compressionRatio: ((selectedFile.size - blob.size) / selectedFile.size * 100).toFixed(2),
        timestamp: new Date().toLocaleString(),
        settings: { ...compressionSettings }
      };
      
      setCompressionHistory(prev => [historyItem, ...prev.slice(0, 9)]); // 保留最近10条记录
      
    } catch (error) {
      console.error('压缩失败:', error);
      if (error.message !== '压缩已取消') {
        setAnalysisError('压缩失败: ' + error.message);
      }
    } finally {
      setIsCompressing(false);
    }
  };

  // 下载压缩后的视频
  const handleDownload = () => {
    if (outputUrl) {
      const a = document.createElement('a');
      a.href = outputUrl;
      a.download = `compressed_${selectedFile.name}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  // 上传配置
  const uploadProps = {
    name: 'file',
    accept: 'video/mp4',
    beforeUpload: () => false,
    onChange: handleFileUpload,
    showUploadList: false,
    disabled: isAnalyzing || isCompressing
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      <Title level={2} style={{ textAlign: 'center', marginBottom: '32px' }}>
        <VideoCameraOutlined style={{ marginRight: '8px' }} />
        视频压缩工具
      </Title>

      <Row gutter={[24, 24]}>
        {/* 文件上传区域 */}
        <Col span={24}>
          <Card>
            <Upload.Dragger {...uploadProps}>
              <p className="ant-upload-drag-icon">
                <UploadOutlined />
              </p>
              <p className="ant-upload-text">点击或拖拽视频（MP4）文件到此区域上传</p>
            </Upload.Dragger>
            
            {selectedFile && (
              <div style={{ marginTop: '16px' }}>
                <Alert
                  message={`已选择文件: ${selectedFile.name}`}
                  description={`文件大小: ${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`}
                  type="success"
                  showIcon
                />
              </div>
            )}
            
            {analysisError && (
              <div style={{ marginTop: '16px' }}>
                <Alert
                  message="分析错误"
                  description={analysisError}
                  type="error"
                  showIcon
                />
              </div>
            )}
          </Card>
        </Col>

        {/* 视频预览和信息 */}
        {selectedFile && videoInfo && (
          <Row gutter={24}>
            {/* 视频预览 */}
            <Col span={12}>
              <Card title={<><PlayCircleOutlined /> 视频预览</>}>
                <video
                  ref={videoRef}
                  controls
                  style={{ width: '100%', maxHeight: '400px' }}
                />
              </Card>
            </Col>

            {/* 视频信息 */}
            <Col span={12}>
              <Card title={<><InfoCircleOutlined /> 视频信息</>}>
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="源文件ID">
                    <Tag color="blue">{videoInfo.fileId}</Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="分辨率">
                    <Tag color="green">{videoInfo.width} × {videoInfo.height}</Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="帧率">
                    <Tag color="orange">{videoInfo.fps} FPS</Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="时长">
                    <Tag color="purple">{formatDuration(videoInfo.duration)}</Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="颜色信息">
                    <Text code>{videoInfo.colorSpace}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="音轨">
                    <Tag color={videoInfo.hasAudio ? 'green' : 'red'}>
                      {videoInfo.hasAudio ? '1条音轨' : '无音轨'}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="视频编码">
                    <Text code>{videoInfo.videoCodec || '未知'}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="音频编码">
                    <Text code>{videoInfo.audioCodec || '未知'}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="比特率">
                    <Text code>{videoInfo.bitrate ? `${videoInfo.bitrate} kbps` : '未知'}</Text>
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            </Col>
          </Row>
        )}

        {/* 压缩设置 */}
        {videoInfo && (
          <>
            {/* 压缩设置 */}
            <Col span={12}>
              <Card title={<><SettingOutlined /> 压缩设置</>}>
                <Space direction="vertical" style={{ width: '100%' }} size="large">
                  {/* 基本设置 */}
                  <div>
                    <Text strong>基本设置</Text>
                    <Row gutter={[16, 16]} style={{ marginTop: '8px' }}>
                      <Col span={12}>
                        <Text>输出分辨率</Text>
                        <Select
                          value={compressionSettings.resolution}
                          onChange={(value) => setCompressionSettings(prev => ({ ...prev, resolution: value }))}
                          style={{ width: '100%', marginTop: '4px' }}
                          disabled={isCompressing}
                        >
                          <Option value="1080p">1080p (1920×1080)</Option>
                          <Option value="720p">720p (1280×720)</Option>
                          <Option value="480p">480p (854×480)</Option>
                          <Option value="360p">360p (640×360)</Option>
                        </Select>
                      </Col>
                      <Col span={12}>
                        <Text>帧率</Text>
                        <Select
                          value={compressionSettings.fps}
                          onChange={(value) => setCompressionSettings(prev => ({ ...prev, fps: value }))}
                          style={{ width: '100%', marginTop: '4px' }}
                          disabled={isCompressing}
                        >
                          <Option value={24}>24 fps</Option>
                          <Option value={25}>25 fps</Option>
                          <Option value={30}>30 fps</Option>
                          <Option value={60}>60 fps</Option>
                        </Select>
                      </Col>
                    </Row>
                  </div>

                  {/* 视频编码设置 */}
                  <div>
                    <Text strong>视频编码</Text>
                    <Row gutter={[16, 16]} style={{ marginTop: '8px' }}>
                      <Col span={12}>
                        <Text>编码器</Text>
                        <Select
                          value="h264"
                          disabled
                          style={{ width: '100%', marginTop: '4px' }}
                        >
                          <Option value="h264">H.264 (x264)</Option>
                        </Select>
                      </Col>
                      <Col span={12}>
                        <Text>预设</Text>
                        <Select
                          value={compressionSettings.preset}
                          onChange={(value) => setCompressionSettings(prev => ({ ...prev, preset: value }))}
                          style={{ width: '100%', marginTop: '4px' }}
                          disabled={isCompressing}
                        >
                          <Option value="ultrafast">ultrafast</Option>
                          <Option value="superfast">superfast</Option>
                          <Option value="veryfast">veryfast</Option>
                          <Option value="faster">faster</Option>
                          <Option value="fast">fast</Option>
                          <Option value="medium">medium</Option>
                          <Option value="slow">slow</Option>
                          <Option value="slower">slower</Option>
                          <Option value="veryslow">veryslow</Option>
                        </Select>
                      </Col>
                    </Row>

                    <div style={{ marginTop: '16px' }}>
                      <Text>恒定质量 (RF: {compressionSettings.rf})</Text>
                      <Slider
                        min={18}
                        max={28}
                        value={compressionSettings.rf}
                        onChange={(value) => setCompressionSettings(prev => ({ ...prev, rf: value }))}
                        style={{ width: '200px', marginLeft: '16px' }}
                        disabled={isCompressing}
                        tipFormatter={(value) => `RF: ${value}`}
                      />
                    </div>
                  </div>

                  {/* 音频设置 */}
                  <div>
                    <Text strong><AudioOutlined /> 音频设置</Text>
                    <Row gutter={[16, 16]} style={{ marginTop: '8px' }}>
                      <Col span={12}>
                        <Text>编码器</Text>
                        <Select
                          defaultValue="aac"
                          style={{ width: '100%', marginTop: '4px' }}
                          disabled
                        >
                          <Option value="aac">AAC (avcodec)</Option>
                        </Select>
                      </Col>
                      <Col span={12}>
                        <Text>比特率</Text>
                        <InputNumber
                          value={compressionSettings.audioBitrate}
                          style={{ width: '100%', marginTop: '4px' }}
                          disabled
                          addonAfter="kbps"
                        />
                      </Col>
                    </Row>
                  </div>
                </Space>
              </Card>
            </Col>

            {/* 压缩控制 */}
            <Col span={24}>
              <Card>
                <Row justify="center" align="middle">
                  <Col>
                    <Button
                      type="primary"
                      size="large"
                      icon={<PlayCircleOutlined />}
                      onClick={handleCompress}
                      loading={isCompressing}
                      disabled={!selectedFile || !videoInfo}
                    >
                      {isCompressing ? '压缩中...' : '开始压缩'}
                    </Button>
                    
                    {outputUrl && (
                      <Button
                        type="primary"
                        size="large"
                        icon={<DownloadOutlined />}
                        onClick={handleDownload}
                        style={{ marginLeft: '16px' }}
                      >
                        下载压缩视频
                      </Button>
                    )}
                  </Col>
                </Row>
                
                {isCompressing && (
                  <div style={{ marginTop: '24px' }}>
                    <Progress percent={progress} />
                    <div style={{ marginTop: '8px', textAlign: 'center' }}>
                      <Text type="secondary">压缩进度: {progress}%</Text>
                    </div>
                    <div style={{ marginTop: '16px', textAlign: 'center' }}>
                      <Button 
                        onClick={() => setIsCompressing(false)}
                        danger
                      >
                        取消压缩
                      </Button>
                    </div>
                  </div>
                )}
                
                {outputUrl && selectedFile && videoInfo && (
                  <div style={{ marginTop: '24px', textAlign: 'center' }}>
                    <Text type="success">
                      压缩完成! 文件大小从 {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB 减少到 {((selectedFile.size * 0.6) / (1024 * 1024)).toFixed(2)} MB (预估)
                    </Text>
                  </div>
                )}
              </Card>
            </Col>
            
            {/* 压缩历史 */}
            {compressionHistory.length > 0 && (
              <Col span={24}>
                <Card title="压缩历史" size="small">
                  <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                    {compressionHistory.map(item => (
                      <div key={item.id} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                        <Text strong>{item.fileName}</Text>
                        <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                          <span>原始大小: {(item.originalSize / (1024 * 1024)).toFixed(2)} MB</span>
                          <span style={{ margin: '0 8px' }}>→</span>
                          <span>压缩后: {(item.compressedSize / (1024 * 1024)).toFixed(2)} MB</span>
                          <span style={{ margin: '0 8px' }}>|</span>
                          <span>压缩率: {item.compressionRatio}%</span>
                          <span style={{ margin: '0 8px' }}>|</span>
                          <span>{item.timestamp}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </Col>
            )}
          </>
        )}

        {/* 输出结果 */}
        {outputUrl && (
          <Col span={24}>
            <Card title={<><DownloadOutlined /> 压缩完成</>}>
              <Row gutter={[24, 24]}>
                <Col span={16}>
                  <video
                    src={outputUrl}
                    controls
                    style={{ width: '100%', maxHeight: '400px' }}
                  />
                </Col>
                <Col span={8}>
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Statistic
                      title="压缩状态"
                      value="完成"
                      valueStyle={{ color: '#3f8600' }}
                    />
                    <Button
                      type="primary"
                      icon={<DownloadOutlined />}
                      onClick={handleDownload}
                      size="large"
                      block
                    >
                      下载压缩后的视频
                    </Button>
                  </Space>
                </Col>
              </Row>
            </Card>
          </Col>
        )}
      </Row>

      {/* 加载状态 */}
      {isAnalyzing && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <Card style={{ textAlign: 'center', maxWidth: '400px' }}>
            <Spin size="large" />
            <Title level={4} style={{ marginTop: '16px' }}>正在分析视频信息...</Title>
            <Text type="secondary">请稍候，我们正在检测您的视频文件</Text>
          </Card>
        </div>
      )}
    </div>
  );
}

export default VideoCompress;

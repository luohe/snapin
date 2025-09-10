import { useState, useRef } from 'react';
import WebcamCapture from '../../components/WebcamCapture';
import {
  HueAdjustment,
  SharpeningAdjustment,
  ExposureAdjustment,
  TintAdjustment,
  ShadowsAdjustment,
  HighlightsAdjustment,
  CurvesAdjustment,
  ColorBalanceAdjustment,
  TemperatureAdjustment,
  BrightnessAdjustment,
  ContrastAdjustment,
  SaturationAdjustment,
  BlurAdjustment,
  GrayscaleAdjustment,
  InvertAdjustment,
  NoiseAdjustment,
  PixelateAdjustment,
  VividnessAdjustment,
  LightnessAdjustment,
  VibranceAdjustment,
  ClarityAdjustment,
  TextureAdjustment
} from './components/filters';
import FabricInitializer from './components/FabricInitializer';
import { PhotoContextProvider, useImageFilters } from './context';
import { Layout, Button, Space } from '@arco-design/web-react';
import './PhotoCapture.css';
import './components/AdjustmentComponents.css';

function PhotoCapture() {
  const [capturedImage, setCapturedImage] = useState<string | null>("http://127.0.0.1:5173/public/48224035d4b4979ec8abc7f4ca673b95.jpg");
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // 处理Fabric初始化完成事件
  const handleFabricInitialized = () => {
    // 初始化完成后的处理逻辑可以在这里添加
    console.log('Fabric.js initialized');
  };
  

  const handleCapture = (imageSrc: string) => {
    setCapturedImage(imageSrc);
  };

  const handleRetake = () => {
    setCapturedImage(null);
  };

  const handleImportImage = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const imageSrc = e.target?.result as string;
        if (imageSrc) {
          setCapturedImage(imageSrc);
        }
      };
      reader.readAsDataURL(file);
    }
    // 重置input值，允许选择同一文件
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (!capturedImage) return (
    <div>
      <WebcamCapture onCapture={handleCapture} />
      <div className="import-image-section">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          style={{ display: 'none' }}
        />
        <Button type="primary" onClick={handleImportImage} className="import-image-btn">
          导入本地图片
        </Button>
      </div>
    </div>
  );

  // 创建一个内部组件来访问context
  const PhotoContent = () => {
    const { resetFilters } = useImageFilters();

    return (
      <Layout className="photo-result">
        <Layout.Header>
          <div className="adjustment-container">
            <HueAdjustment />
            <BrightnessAdjustment />
            <SaturationAdjustment />
            <LightnessAdjustment />
            <SharpeningAdjustment />
            <ExposureAdjustment />
            <TintAdjustment />
            <ShadowsAdjustment />
            <HighlightsAdjustment />
            <CurvesAdjustment />
            <ColorBalanceAdjustment />
            <VividnessAdjustment />
            <ClarityAdjustment />
            <TextureAdjustment />
            <TemperatureAdjustment />
            <ContrastAdjustment />
            <VibranceAdjustment />
            <BlurAdjustment />
            <GrayscaleAdjustment />
            <InvertAdjustment />
            <NoiseAdjustment />
            <PixelateAdjustment />
          </div>
        </Layout.Header>
        <Layout.Content>
          <FabricInitializer 
            capturedImage={capturedImage} 
            onInitialized={handleFabricInitialized} 
          />
          <Space style={{ width: '100%', justifyContent: 'center' }}>
            <Button type="primary" status="danger" onClick={handleRetake}>重新拍照</Button>
            <Button onClick={resetFilters} className="reset-params-btn">重置所有参数</Button>
          </Space>
        </Layout.Content>
      </Layout>
    );
  };

  return (
    <PhotoContextProvider>
      <PhotoContent />
    </PhotoContextProvider>
  )
}

export default PhotoCapture;
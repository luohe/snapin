import React, { useState } from 'react';
import WebcamCapture from '../../components/WebcamCapture';
import HueAdjustmentWithEffect from './components/parameters/HueAdjustmentWithEffect';
import TemperatureAdjustmentWithEffect from './components/parameters/TemperatureAdjustmentWithEffect';
import BrightnessAdjustmentWithEffect from './components/parameters/BrightnessAdjustmentWithEffect';
import ContrastAdjustmentWithEffect from './components/parameters/ContrastAdjustmentWithEffect';
import SaturationAdjustmentWithEffect from './components/parameters/SaturationAdjustmentWithEffect';
import BlurAdjustmentWithEffect from './components/parameters/BlurAdjustmentWithEffect';
import GrayscaleAdjustmentWithEffect from './components/parameters/GrayscaleAdjustmentWithEffect';
import InvertAdjustmentWithEffect from './components/parameters/InvertAdjustmentWithEffect';
import NoiseAdjustmentWithEffect from './components/parameters/NoiseAdjustmentWithEffect';
import PixelateAdjustmentWithEffect from './components/parameters/PixelateAdjustmentWithEffect';
import VibranceAdjustmentWithEffect from './components/parameters/VibranceAdjustmentWithEffect';
import FabricInitializer from './components/FabricInitializer';
import { FabricProvider } from './components/FabricContext';
import { Layout, Card, Button, Space } from '@arco-design/web-react';
import './PhotoCapture.css';
import './components/AdjustmentComponents.css';

function PhotoCapture() {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  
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

  if (!capturedImage) return <WebcamCapture onCapture={handleCapture} />;

  return (
    <FabricProvider>
    <Layout className="photo-result">
      <Layout.Sider width={400}>
        <FabricInitializer 
          capturedImage={capturedImage} 
          onInitialized={handleFabricInitialized} 
        />
        <Space style={{ width: '100%', justifyContent: 'center' }}>
          <Button type="primary" status="danger" onClick={handleRetake}>重新拍照</Button>
        </Space>
      </Layout.Sider>
      <Layout.Content>
        <div className="adjustment-container">
          <HueAdjustmentWithEffect />
          <TemperatureAdjustmentWithEffect />
          <BrightnessAdjustmentWithEffect />
          <ContrastAdjustmentWithEffect />
          <SaturationAdjustmentWithEffect />
          <VibranceAdjustmentWithEffect />
          <BlurAdjustmentWithEffect />
          <GrayscaleAdjustmentWithEffect />
          <InvertAdjustmentWithEffect />
          <NoiseAdjustmentWithEffect />
          <PixelateAdjustmentWithEffect />
        </div>
      </Layout.Content>
    </Layout>
    </FabricProvider>
  )
}

export default PhotoCapture;
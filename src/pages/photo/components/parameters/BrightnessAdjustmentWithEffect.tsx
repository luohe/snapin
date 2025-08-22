import React, { useEffect, useState } from 'react';
import { useFabric } from '../FabricContext';
import { filters } from 'fabric';
import { Slider, Typography } from '@arco-design/web-react';

const BrightnessAdjustmentWithEffect = () => {
  const { imageObjectRef, fabricCanvasRef } = useFabric();
  // 亮度状态
  const [brightness, setBrightness] = useState(0);

  // 应用亮度调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 亮度调整实现
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的亮度滤镜
      const brightnessFilterIndex = filtersArray.findIndex((filter: any) => filter.type === 'Brightness');
      if (brightnessFilterIndex !== -1) {
        filtersArray.splice(brightnessFilterIndex, 1);
      }
      
      // 添加新的亮度滤镜（如果亮度不为0）
      if (brightness !== 0) {
        const brightnessFilter = new filters.Brightness({
          brightness: brightness / 100 // 转换为-1到1的范围
        });
        filtersArray.push(brightnessFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [brightness]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">亮度</Typography.Text>
    <Slider 
      min={-100} 
      max={100} 
      value={brightness} 
      onChange={(value) => setBrightness(value as number)} 
      className="brightness-slider"
    />
    <Typography.Text className="adjustment-value">{brightness}%</Typography.Text>
    </div>
  );
};

export default BrightnessAdjustmentWithEffect;
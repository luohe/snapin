import React, { useEffect, useState } from 'react';
import { useFabric } from '../FabricContext';
import { filters } from 'fabric';
import { Slider, Typography } from '@arco-design/web-react';

const NoiseAdjustmentWithEffect = () => {
  const { imageObjectRef, fabricCanvasRef } = useFabric();
  // 噪点状态
  const [noise, setNoise] = useState(0);

  // 应用噪点调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 噪点调整实现
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的噪点滤镜
      const noiseFilterIndex = filtersArray.findIndex((filter: any) => filter.type === 'Noise');
      if (noiseFilterIndex !== -1) {
        filtersArray.splice(noiseFilterIndex, 1);
      }
      
      // 添加新的噪点滤镜（如果噪点不为0）
      if (noise !== 0) {
        const noiseFilter = new filters.Noise({
          noise: noise * 10 // 转换为合适的范围
        });
        filtersArray.push(noiseFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [noise]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">噪点</Typography.Text>
    <Slider 
      min={0} 
      max={100} 
      value={noise} 
      onChange={(value) => setNoise(value as number)} 
      className="noise-slider"
    />
    <Typography.Text className="adjustment-value">{noise}</Typography.Text>
    </div>
  );
};

export default NoiseAdjustmentWithEffect;
import React, { useEffect, useState } from 'react';
import { useFabric } from '../FabricContext';
import { filters } from 'fabric';
import { Slider, Typography } from '@arco-design/web-react';

const PixelateAdjustmentWithEffect = () => {
  const { imageObjectRef, fabricCanvasRef } = useFabric();
  // 像素化状态
  const [pixelate, setPixelate] = useState(0);

  // 应用像素化调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 像素化调整实现
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的像素化滤镜
      const pixelateFilterIndex = filtersArray.findIndex((filter: any) => filter.type === 'Pixelate');
      if (pixelateFilterIndex !== -1) {
        filtersArray.splice(pixelateFilterIndex, 1);
      }
      
      // 添加新的像素化滤镜（如果像素化值不为0）
      if (pixelate !== 0) {
        const pixelateFilter = new filters.Pixelate({
          blocksize: pixelate
        });
        filtersArray.push(pixelateFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [pixelate]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">像素化</Typography.Text>
    <Slider 
      min={0} 
      max={50} 
      value={pixelate} 
      onChange={(value) => setPixelate(value as number)} 
      className="pixelate-slider"
    />
    <Typography.Text className="adjustment-value">{pixelate}</Typography.Text>
    </div>
  );
};

export default PixelateAdjustmentWithEffect;
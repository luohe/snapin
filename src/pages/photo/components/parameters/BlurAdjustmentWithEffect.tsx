import React, { useEffect, useState } from 'react';
import { useFabric } from '../FabricContext';
import { filters } from 'fabric';
import { Slider, Typography } from '@arco-design/web-react';

const BlurAdjustmentWithEffect = () => {
  const { imageObjectRef, fabricCanvasRef } = useFabric();
  // 模糊度状态
  const [blur, setBlur] = useState(0);

  // 应用模糊度调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 模糊度调整实现
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的模糊滤镜
      const blurFilterIndex = filtersArray.findIndex((filter: any) => filter.type === 'Blur');
      if (blurFilterIndex !== -1) {
        filtersArray.splice(blurFilterIndex, 1);
      }
      
      // 添加新的模糊滤镜（如果模糊度不为0）
      if (blur !== 0) {
        const blurFilter = new filters.Blur({
          blur: blur / 100 // 转换为0到1的范围
        });
        filtersArray.push(blurFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [blur]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">模糊度</Typography.Text>
    <Slider 
      min={0} 
      max={100} 
      value={blur} 
      onChange={(value) => setBlur(value as number)} 
      className="blur-slider"
    />
    <Typography.Text className="adjustment-value">{blur}%</Typography.Text>
    </div>
  );
};

export default BlurAdjustmentWithEffect;
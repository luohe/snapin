import React, { useEffect, useState } from 'react';
import { useFabric } from '../FabricContext';
import { filters } from 'fabric';
import { Checkbox, Typography } from '@arco-design/web-react';

const GrayscaleAdjustmentWithEffect = () => {
  const { imageObjectRef, fabricCanvasRef } = useFabric();
  // 灰度状态
  const [grayscale, setGrayscale] = useState(false);

  // 应用灰度调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 灰度调整实现
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的灰度滤镜
      const grayscaleFilterIndex = filtersArray.findIndex((filter: any) => filter.type === 'Grayscale');
      if (grayscaleFilterIndex !== -1) {
        filtersArray.splice(grayscaleFilterIndex, 1);
      }
      
      // 添加新的灰度滤镜（如果启用灰度）
      if (grayscale) {
        const grayscaleFilter = new filters.Grayscale();
        filtersArray.push(grayscaleFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [grayscale]);

  return (
    <div className="adjustment checkbox">
      <Checkbox 
        checked={grayscale} 
        onChange={(value) => setGrayscale(value as boolean)} 
      >
        <Typography.Text className="adjustment-text">灰度</Typography.Text>
      </Checkbox>
    </div>
  );
};

export default GrayscaleAdjustmentWithEffect;
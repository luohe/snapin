import React, { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { filters } from 'fabric';
import { Checkbox, Typography } from '@arco-design/web-react';

const GrayscaleAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const grayscale = imageFilters.grayscale || false;

  // 应用灰度调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 灰度调整实现
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的灰度滤镜
      const grayscaleFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Grayscale');
      if (grayscaleFilterIndex !== -1) {
        filtersArray.splice(grayscaleFilterIndex, 1);
      }
      
      // 添加新的灰度滤镜（如果启用灰度）
      if (grayscale) {
        const grayscaleFilter = new filters.Grayscale();
        (grayscaleFilter as any).filterId = 'Grayscale';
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
        onChange={(value) => setFilter({ grayscale: value })} 
      >
        <Typography.Text className="adjustment-text">灰度</Typography.Text>
      </Checkbox>
    </div>
  );
};

export default GrayscaleAdjustment;
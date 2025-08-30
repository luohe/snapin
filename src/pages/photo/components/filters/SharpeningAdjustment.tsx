import React, { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { filters } from 'fabric';
import { Slider, Typography } from '@arco-design/web-react';

const SharpeningAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const sharpening = imageFilters.sharpening || 0;

  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的锐化滤镜
      const sharpenFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Sharpen');
      if (sharpenFilterIndex !== -1) {
        filtersArray.splice(sharpenFilterIndex, 1);
      }
      
      // 添加新的锐化滤镜（使用Convolute滤镜模拟锐化效果）
if (sharpening > 0) {
  const sharpenFilter = new filters.Convolute({
    matrix: [0, -1, 0, -1, 5 + sharpening/25, -1, 0, -1, 0] // 锐化卷积核
  });
  (sharpenFilter as any).filterId = 'Sharpen';
  filtersArray.push(sharpenFilter);
}
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [sharpening]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">锐化</Typography.Text>
      <Slider 
        min={0}
        max={100}
        value={sharpening}
        onChange={(value) => setFilter({ sharpening: value as number })}
        className="sharpening-slider"
      />
      <Typography.Text className="adjustment-value">{sharpening}%</Typography.Text>
    </div>
  );
};

export default SharpeningAdjustment;
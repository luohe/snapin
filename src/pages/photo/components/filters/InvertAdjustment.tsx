import React, { useEffect } from 'react';
import { filters } from 'fabric';
import { useInitialization, useImageFilters } from '../../context';
import { Checkbox, Typography } from '@arco-design/web-react';

const InvertAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const invert = imageFilters.invert || false;

  // 应用反转调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 反转调整实现
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的反转滤镜
      const invertFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Invert');
      if (invertFilterIndex !== -1) {
        filtersArray.splice(invertFilterIndex, 1);
      }
      
      // 添加新的反转滤镜（如果启用反转）
      if (invert) {
        const invertFilter = new filters.Invert();
        (invertFilter as any).filterId = 'Invert';
        filtersArray.push(invertFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [invert]);

  return (
    <div className="adjustment checkbox">
      <Checkbox 
        checked={invert} 
        onChange={(value) => setFilter({ invert: value })} 
      >
        <Typography.Text className="adjustment-text">反转</Typography.Text>
      </Checkbox>
    </div>
  );
};

export default InvertAdjustment;
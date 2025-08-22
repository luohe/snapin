import React, { useEffect, useState } from 'react';
import { useFabric } from '../FabricContext';
import { filters } from 'fabric';
import { Slider, Typography } from '@arco-design/web-react';

const VibranceAdjustmentWithEffect = () => {
  const { imageObjectRef, fabricCanvasRef } = useFabric();
  // 鲜艳度状态
  const [vibrance, setVibrance] = useState(0);

  // 应用鲜艳度调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 鲜艳度调整实现
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的鲜艳度滤镜
      const vibranceFilterIndex = filtersArray.findIndex((filter: any) => filter.type === 'Vibrance');
      if (vibranceFilterIndex !== -1) {
        filtersArray.splice(vibranceFilterIndex, 1);
      }
      
      // 添加新的鲜艳度滤镜（如果鲜艳度不为0）
      if (vibrance !== 0) {
        const vibranceFilter = new filters.Vibrance({
          vibrance: vibrance / 100 // 转换为-1到1的范围
        });
        filtersArray.push(vibranceFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [vibrance]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">鲜艳度</Typography.Text>
    <Slider 
      min={-100} 
      max={100} 
      value={vibrance} 
      onChange={(value) => setVibrance(value as number)} 
      className="vibrance-slider"
    />
    <Typography.Text className="adjustment-value">{vibrance}%</Typography.Text>
    </div>
  );
};

export default VibranceAdjustmentWithEffect;
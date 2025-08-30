import { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { filters } from 'fabric';
import { Slider, Typography } from '@arco-design/web-react';

const SaturationAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  // 饱和度状态
  const saturation = imageFilters.saturation || 0;

  // 应用饱和度调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 饱和度调整实现
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的饱和度滤镜
      const saturationFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Saturation');
      if (saturationFilterIndex !== -1) {
        filtersArray.splice(saturationFilterIndex, 1);
      }
      
      // 添加新的饱和度滤镜（如果饱和度不为0）
      if (saturation !== 0) {
        const saturationFilter = new filters.Saturation({
          saturation: saturation / 100 // 转换为-1到1的范围
        });
        (saturationFilter as any).filterId = 'Saturation';
        filtersArray.push(saturationFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [saturation]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">饱和度</Typography.Text>
      <Slider 
        min={-100} 
        max={100} 
        value={saturation} 
        onChange={(value) => setFilter({ saturation: value as number })} 
        className="saturation-slider"
      />
      <Typography.Text className="adjustment-value">{saturation}%</Typography.Text>
    </div>
  );
};

export default SaturationAdjustment;
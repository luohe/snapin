import { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { Slider, Typography } from '@arco-design/web-react';
import { Lightness } from '../customFilter/Lightness';

const LightnessAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  // 明度状态
  const lightness = imageFilters.lightness || 0;

  // 应用明度调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 明度调整实现
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的明度滤镜
      const LightnessFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Lightness');
      if (LightnessFilterIndex !== -1) {
        filtersArray.splice(LightnessFilterIndex, 1);
      }
      
      // 添加新的明度滤镜（如果明度不为0）
      if (lightness !== 0) {
        const LightnessFilter = new Lightness({
          lightness: lightness / 100 // 转换为-1到1的范围
        });
        (LightnessFilter as any).filterId = 'Lightness';
        filtersArray.push(LightnessFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [lightness]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">明度</Typography.Text>
    <Slider 
      min={-100} 
      max={100} 
      value={lightness} 
      onChange={(value) => setFilter({ lightness: value as number })} 
      className="lightness-slider"
    />
    <Typography.Text className="adjustment-value">{lightness}%</Typography.Text>
    </div>
  );
};

export default LightnessAdjustment;
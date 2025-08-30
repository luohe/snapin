import { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { filters } from 'fabric';
import { Slider, Typography } from '@arco-design/web-react';

const TemperatureAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  // 色温状态
  const temperature = imageFilters.temperature || 0;

  // 应用色温调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 色温调整实现（通过调整RGB值模拟色温效果）
      // 修复：从imageObjectRef获取filters而不是fabricCanvasRef
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的色温滤镜
      const tempFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Gamma');
      if (tempFilterIndex !== -1) {
        filtersArray.splice(tempFilterIndex, 1);
      }
      
      // 添加新的色温滤镜（如果色温不为0）
      if (temperature !== 0) {
        // 根据色温值计算RGB调整值
        let r = 1, g = 1, b = 1;
        if (temperature > 0) {
          // 暖色调：增加红色，减少蓝色
          r = 1 + temperature / 2000;
          b = 1 - temperature / 2000;
        } else if (temperature < 0)  {
          // 冷色调：增加蓝色，减少红色
          r = 1 + temperature / 2000;
          b = 1 - temperature / 2000;
        }
        
        // 使用正确的Gamma构造函数
        const gammaFilter = new filters.Gamma({
          gamma: [r, g, b]
        });
        (gammaFilter as any).filterId = 'Gamma';
        filtersArray.push(gammaFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [temperature]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">色温</Typography.Text>
    <Slider 
      min={-1000} 
      max={1000} 
      value={temperature} 
        onChange={(value) => setFilter({ temperature: value as number })} 
      className="temperature-slider"
    />
    <Typography.Text className="adjustment-value">{temperature}K</Typography.Text>
    </div>
  );
};

export default TemperatureAdjustment;
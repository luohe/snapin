import { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { filters } from 'fabric';
import { Slider, Typography } from '@arco-design/web-react';

const HueAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const hue = imageFilters.hue || 0;
  // 应用色相调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 色相调整实现
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的色相滤镜
      const hueFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'HueRotation');
      if (hueFilterIndex !== -1) {
        filtersArray.splice(hueFilterIndex, 1);
      }
      
      // 添加新的色相滤镜（如果色相不为0）
      if (hue !== 0) {
        // 使用正确的HueRotation构造函数
        const hueFilter = new filters.HueRotation({
          rotation: hue / 180 // Fabric.js中色相值为-1到1
        });
        (hueFilter as any).filterId = 'HueRotation';
        filtersArray.push(hueFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [hue]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">色相</Typography.Text>
      <Slider 
        min={-180} 
        max={180} 
        value={hue} 
        onChange={(value) => setFilter({ hue: value as number })} 
        className="hue-slider"
      />
      <Typography.Text className="adjustment-value">{hue}°</Typography.Text>
    </div>
  );
};

export default HueAdjustment;
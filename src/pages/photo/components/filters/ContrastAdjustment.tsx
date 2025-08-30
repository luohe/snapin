import { useEffect } from 'react';
import { filters } from 'fabric';
import { useInitialization, useImageFilters } from '../../context';
import { Slider, Typography } from '@arco-design/web-react';

const ContrastAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  // 对比度状态
  const contrast = imageFilters.contrast || 0;

  // 应用对比度调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 对比度调整实现
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的对比度滤镜
      const contrastFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Contrast');
      if (contrastFilterIndex !== -1) {
        filtersArray.splice(contrastFilterIndex, 1);
      }
      
      // 添加新的对比度滤镜（如果对比度不为0）
      if (contrast !== 0) {
        const contrastFilter = new filters.Contrast({
          contrast: contrast / 100 // 转换为-1到1的范围
        });
        (contrastFilter as any).filterId = 'Contrast';
        filtersArray.push(contrastFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [contrast]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">对比度</Typography.Text>
    <Slider 
      min={-100} 
      max={100} 
      value={contrast} 
      onChange={(value) => setFilter({ contrast: value as number })} 
      className="contrast-slider"
    />
    <Typography.Text className="adjustment-value">{contrast}%</Typography.Text>
    </div>
  );
};

export default ContrastAdjustment;
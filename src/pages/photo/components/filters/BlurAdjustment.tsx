import { useEffect } from 'react';
import { filters } from 'fabric';
import { useInitialization, useImageFilters } from '../../context';
import { Slider, Typography } from '@arco-design/web-react';

const BlurAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  // 模糊度状态
  const blur = imageFilters.blur || 0;

  // 应用模糊度调整
  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      // 模糊度调整实现
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的模糊滤镜
      const blurFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Blur');
      if (blurFilterIndex !== -1) {
        filtersArray.splice(blurFilterIndex, 1);
      }
      
      // 添加新的模糊滤镜（如果模糊度不为0）
      if (blur !== 0) {
        const blurFilter = new filters.Blur({
          blur: blur / 100 // 转换为0到1的范围
        });
        (blurFilter as any).filterId = 'Blur';
        filtersArray.push(blurFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [blur]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">模糊度</Typography.Text>
    <Slider 
      min={0} 
      max={100} 
      value={blur} 
      onChange={(value) => setFilter({ blur: value as number })} 
      className="blur-slider"
    />
    <Typography.Text className="adjustment-value">{blur}%</Typography.Text>
    </div>
  );
};

export default BlurAdjustment;
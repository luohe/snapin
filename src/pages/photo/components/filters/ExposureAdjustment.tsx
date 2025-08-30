import { useEffect } from 'react';
import { filters } from 'fabric';
import { useInitialization, useImageFilters } from '../../context';
import { Slider, Typography } from '@arco-design/web-react';

const ExposureAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const exposure = imageFilters.exposure || 0;

  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的曝光滤镜
      const exposureFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Exposure');
      if (exposureFilterIndex !== -1) {
        filtersArray.splice(exposureFilterIndex, 1);
      }
      
      // 添加新的曝光滤镜
      if (exposure !== 0) {
        const exposureFilter = new filters.Brightness({
          brightness: exposure / 100 // 使用亮度滤镜模拟曝光效果
        });
        (exposureFilter as any).filterId = 'Exposure';
        filtersArray.push(exposureFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [exposure]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">曝光</Typography.Text>
      <Slider 
        min={-100}
        max={100}
        value={exposure}
        onChange={(value) => setFilter({ exposure: value as number })}
        className="exposure-slider"
      />
      <Typography.Text className="adjustment-value">{exposure}%</Typography.Text>
    </div>
  );
};

export default ExposureAdjustment;
import { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { Slider, Typography } from '@arco-design/web-react';
import { Exposure } from '../customFilter/Exposure';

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
        const exposureFilter = new Exposure({
          exposure: exposure / 100 // 转换为-1到1的范围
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
      <Typography.Text className="adjustment-value">{(exposure/100).toFixed(2)}EV</Typography.Text>
    </div>
  );
};

export default ExposureAdjustment;
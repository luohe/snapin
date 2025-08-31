import { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { Slider, Typography } from '@arco-design/web-react';
import { Shadow } from '../customFilter/Shadow'

const ShadowsAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const shadows = imageFilters.shadows || 0;

  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的阴影和高光滤镜
      const shadowFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Shadows');
      if (shadowFilterIndex !== -1) filtersArray.splice(shadowFilterIndex, 1);

      // 添加阴影滤镜
      if (shadows !== 0) {

    const shadowFilter = new Shadow({
      shadowIntensity: shadows / 50,
    });
    (shadowFilter as any).filterId = 'Shadows';
    filtersArray.push(shadowFilter);
      }

      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [shadows]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">阴影</Typography.Text>
      <Slider 
        min={-50}
        max={50}
        value={shadows}
        onChange={(value) => setFilter({ shadows: value as number })}
        className="shadows-slider"
      />
      <Typography.Text className="adjustment-value">{shadows}%</Typography.Text>
    </div>
  );
};

export default ShadowsAdjustment;
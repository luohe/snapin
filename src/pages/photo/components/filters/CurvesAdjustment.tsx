import { useEffect } from 'react';
import { filters } from 'fabric';
import { useInitialization, useImageFilters } from '../../context';
import { Slider, Typography } from '@arco-design/web-react';

const CurvesAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const curves = imageFilters.curves || [0, 0, 255, 255];
  const curvesValue = curves[0] || 0;

  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的曲线滤镜
      const curvesFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Curves');
      if (curvesFilterIndex !== -1) {
        filtersArray.splice(curvesFilterIndex, 1);
      }
      
      // 使用亮度和对比度组合模拟曲线效果
      if (curvesValue !== 0) {
        // 曲线值为正时增强对比度，为负时降低对比度
        const contrastValue = curvesValue > 0 ? 1 + curvesValue / 100 : 1 + curvesValue / 200;
        const brightnessValue = curvesValue > 0 ? curvesValue / 200 : curvesValue / 100;
        
        const curvesFilter = new filters.ColorMatrix({
          matrix: [
            contrastValue, 0, 0, 0, brightnessValue,
            0, contrastValue, brightnessValue, 0, 0,
            0, brightnessValue, contrastValue, 0, 0,
            0, 0, 0, 1, 0
          ]
        });
        (curvesFilter as any).filterId = 'Curves';
        filtersArray.push(curvesFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [curves]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">曲线</Typography.Text>
      <Slider 
        min={-50}
        max={50}
        value={curvesValue}
        onChange={(value) => setFilter({ curves: [value as number, 0, 255, 255] })}
        className="curves-slider"
      />
      <Typography.Text className="adjustment-value">{curves}</Typography.Text>
    </div>
  );
};

export default CurvesAdjustment;
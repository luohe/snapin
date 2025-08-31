import { useEffect } from 'react';
import { filters } from 'fabric';
import { useInitialization, useImageFilters } from '../../context';
import { Slider, Typography } from '@arco-design/web-react';

const HighlightsAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const shadows = imageFilters.shadows || 0;
  const highlights = imageFilters.highlights || 0;

  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      const filtersArray = imageObjectRef.current.filters || [];

      const highlightFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Highlights');
      if (highlightFilterIndex !== -1) filtersArray.splice(highlightFilterIndex, 1);

      // 添加高光滤镜
      if (highlights !== 0) {
        // 将高光值(-50到50)映射到Contrast滤镜的期望范围(-1到1)
        const contrastValue = highlights / 50;
        const highlightFilter = new filters.Contrast({
          contrast: contrastValue
        });
        (highlightFilter as any).filterId = 'Highlights';
        filtersArray.push(highlightFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [shadows, highlights]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">高光</Typography.Text>
      <Slider 
        min={-50}
        max={50}
        value={highlights}
        onChange={(value) => setFilter({ highlights: value as number })}
        className="highlights-slider"
      />
      <Typography.Text className="adjustment-value">{highlights}%</Typography.Text>
    </div>
  );
};

export default HighlightsAdjustment;

import { useEffect } from 'react';
import { filters } from 'fabric';
import { useInitialization, useImageFilters } from '../../context';
import { Slider, Typography } from '@arco-design/web-react';

const ShadowsHighlightsAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const shadows = imageFilters.shadows || 0;
  const highlights = imageFilters.highlights || 0;

  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的阴影和高光滤镜
      const shadowFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Shadows');
      if (shadowFilterIndex !== -1) filtersArray.splice(shadowFilterIndex, 1);

      const highlightFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Highlights');
      if (highlightFilterIndex !== -1) filtersArray.splice(highlightFilterIndex, 1);

      // 添加阴影滤镜
      if (shadows !== 0) {
        const shadowFilter = new filters.Brightness({
          brightness: shadows / 100
        });
        (shadowFilter as any).filterId = 'Shadows';
        filtersArray.push(shadowFilter);
      }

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
      <Typography.Text className="adjustment-text">阴影</Typography.Text>
      <Slider 
        min={-50}
        max={50}
        value={shadows}
        onChange={(value) => setFilter({ shadows: value as number })}
        className="shadows-slider"
      />
      <Typography.Text className="adjustment-value">{shadows}%</Typography.Text>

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

export default ShadowsHighlightsAdjustment;
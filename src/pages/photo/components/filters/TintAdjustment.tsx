import { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { filters } from 'fabric';
import { Slider, Typography } from '@arco-design/web-react';

const TintAdjustment = () => {
const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const tint = imageFilters.tint || 0;

 useEffect(() => {
   if (imageObjectRef.current && fabricCanvasRef.current) {
     const filtersArray = imageObjectRef.current.filters || [];
     
    // 移除现有的色调滤镜
    const tintFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Tint');
    if (tintFilterIndex !== -1) {
      filtersArray.splice(tintFilterIndex, 1);
    }

// 添加新的色调滤镜
if (tint !== 0) {
  const tintFilter = new filters.ColorMatrix({
    matrix: [
      1, 0, 0, 0, tint / 50,  // 红色通道偏移
      0, 1, 0, 0, 0,          // 绿色通道不变
      0, 0, 1, 0, -tint / 50, // 蓝色通道偏移
      0, 0, 0, 1, 0           // alpha通道不变
    ]
  });
  (tintFilter as any).filterId = 'Tint'; // 使用filterId替代type属性
  filtersArray.push(tintFilter);
}
     
     imageObjectRef.current.applyFilters(filtersArray);
     fabricCanvasRef.current.renderAll();
   }
 }, [tint]);

 return (
   <div className="adjustment">
     <Typography.Text className="adjustment-text">色调</Typography.Text>
     <Slider 
       min={-50}
       max={50}
       value={tint}
       onChange={(value) => setFilter({ tint: value as number })}
       className="tint-slider"
     />
     <Typography.Text className="adjustment-value">{tint}</Typography.Text>
   </div>
 );
};

export default TintAdjustment;
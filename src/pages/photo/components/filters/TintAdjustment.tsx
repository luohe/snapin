import { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { filters } from 'fabric';
import { Slider, Typography } from '@arco-design/web-react';

const TintAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const tint = imageFilters.tint || 0;

  useEffect(() => {
    // 确保图像和画布已初始化
    if (!imageObjectRef.current || !fabricCanvasRef.current) return;

    const imageObject = imageObjectRef.current;
    // 获取当前滤镜数组（初始化空数组）
    const filtersArray = imageObject.filters || [];

    // 移除现有的色调滤镜
    const tintFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Tint');
    if (tintFilterIndex !== -1) {
      filtersArray.splice(tintFilterIndex, 1);
    }
    if (tint !== 0) {
      
  // 添加色调滤镜（如果tint不为0）
  if (tint !== 0) {
    // 多重限制策略
    const maxAngle = Math.PI / 8; // 22.5度，更保守
    
    // 非线性响应：中间敏感，两端平缓
    const normalized = tint / 50;
    const curved = Math.sign(normalized) * Math.pow(Math.abs(normalized), 1.3);
    const hueAngle = curved * maxAngle;
    
    // 额外的饱和度保护：限制极端颜色的饱和度变化
    const saturationProtection = 0.8 + 0.2 * Math.cos(hueAngle * 2);
    
    const cos = Math.cos(hueAngle);
    const sin = Math.sin(hueAngle);
    
    const matrix = [
      (0.213 + cos * 0.787 - sin * 0.213) * saturationProtection, 
      (0.715 - cos * 0.715 - sin * 0.715) * saturationProtection, 
      (0.072 - cos * 0.072 + sin * 0.928) * saturationProtection, 0, 0,
      
      (0.213 - cos * 0.213 + sin * 0.143) * saturationProtection, 
      (0.715 + cos * 0.285 + sin * 0.140) * saturationProtection, 
      (0.072 - cos * 0.072 - sin * 0.283) * saturationProtection, 0, 0,
      
      (0.213 - cos * 0.213 - sin * 0.787) * saturationProtection, 
      (0.715 - cos * 0.715 + sin * 0.715) * saturationProtection, 
      (0.072 + cos * 0.928 + sin * 0.072) * saturationProtection, 0, 0,
      
      0, 0, 0, 1, 0
    ];

    const tintFilter = new filters.ColorMatrix({ matrix });
      (tintFilter as any).filterId = 'Tint';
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
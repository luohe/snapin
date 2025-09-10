import { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { Slider, Typography } from '@arco-design/web-react';
import { Texture } from '../customFilter/Texture';

const TextureAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const texture = imageFilters.texture || 0;

  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的纹理滤镜
      const textureFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Texture');
      if (textureFilterIndex !== -1) {
        filtersArray.splice(textureFilterIndex, 1);
      }
      
      // 添加新的纹理滤镜（如果纹理强度不为0）
      if (texture !== 0) {
        const textureFilter = new Texture({
          textureIntensity: texture / 50, // 转换为0到3的范围，增强效果
          radius: 3,                      // 导向滤波窗口半径
          epsilon: 0.02,                  // 导向滤波正则化参数（自适应调整）
          usmAmount: 1.5,                 // USM增强系数（根据噪声水平自适应调整）
          boxBlurRadius: 2,               // 盒滤波半径
          noiseSuppressionLevel: 0.7      // 噪声抑制水平（0-1，值越大抑制越强）
        });
        (textureFilter as any).filterId = 'Texture';
        filtersArray.push(textureFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [texture]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">纹理</Typography.Text>
      <Slider 
        min={0}
        max={150}
        value={texture}
        onChange={(value) => setFilter({ texture: value as number })}
        className="texture-slider"
      />
      <Typography.Text className="adjustment-value">{texture}%</Typography.Text>
    </div>
  );
};

export default TextureAdjustment;
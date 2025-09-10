import { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { Slider, Typography } from '@arco-design/web-react';
import { Texture } from '../customFilter/Texture';

const TextureAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const texture = imageFilters.texture || 75;

  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      const filtersArray = imageObjectRef.current.filters || [];
      
      console.log(filtersArray);
      // 移除现有的纹理滤镜
      const textureFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Texture');
      if (textureFilterIndex !== -1) {
        filtersArray.splice(textureFilterIndex, 1);
      }
      // 添加新的纹理滤镜（如果纹理强度不为默认值75）
      if (texture !== 75) {
        // 将滑块值(0-150)转换为纹理强度(-2.0到2.0)，增强效果可见性
        // 0-75映射到-2.0到0，75-150映射到0到2.0
        let textureStrength: number;
        if (texture <= 75) {
          textureStrength = (texture - 75) / 75.0 * 2.0; // -2.0 到 0
        } else {
          textureStrength = (texture - 75) / 75.0 * 2.0; // 0 到 2.0
        }
        
        // 确保最小效果可见性
        if (Math.abs(textureStrength) < 0.1) {
          textureStrength = textureStrength < 0 ? -0.1 : 0.1;
        }
        
        const textureFilter = new Texture({
          textureStrength: textureStrength,
          radius: 1.8,             // 进一步减小半径，增强局部效果
          epsilon: 0.001          // 极小的epsilon，最大化细节敏感性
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
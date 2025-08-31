import { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { Slider, Typography } from '@arco-design/web-react';
import { Vividness } from '../customFilter/Vividness';

const VividnessAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const vividness = imageFilters.vividness || 0; // 滑块值：0-100

  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的曝光滤镜
      const vividnessFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Vividness');
      if (vividnessFilterIndex !== -1) {
        filtersArray.splice(vividnessFilterIndex, 1);
      }
      
      if (vividness !== 0) {
        const vividnessFilter = new Vividness({
          vividness: vividness / 100 // 转换为-1到1的范围
        });
        (vividnessFilter as any).filterId = 'Vividness';
        filtersArray.push(vividnessFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [vividness]);

  return (
    <div className="adjustment" style={{ margin: '16px 0' }}>
      <Typography.Text className="adjustment-text" style={{ marginRight: '8px' }}>
        鲜明度
      </Typography.Text>
      <Slider
        min={0}
        max={100}
        value={vividness}
        step={1} // 步长设为1，调节更精细
        onChange={(value) => {
          // 修复：确保value是数字类型（Arco Slider可能返回string）
          setFilter({ vividness: Number(value) });
        }}
        className="vividness-slider"
        style={{ width: '200px', margin: '0 16px' }}
      />
      <Typography.Text className="adjustment-value">
        {vividness}% {/* 显示百分比，更直观（原0.xx格式易误解） */}
      </Typography.Text>
    </div>
  );
};

export default VividnessAdjustment;
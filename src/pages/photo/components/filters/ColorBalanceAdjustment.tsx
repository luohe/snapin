import { useEffect } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { filters } from 'fabric';
import { Slider, Typography } from '@arco-design/web-react';

const ColorBalanceAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const colorBalance = imageFilters.colorBalance || { red: 0, green: 0, blue: 0 };
  const { red, green, blue } = colorBalance;

  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的色彩平衡滤镜
      const colorBalanceIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'ColorBalance');
      if (colorBalanceIndex !== -1) {
        filtersArray.splice(colorBalanceIndex, 1);
      }

  // 添加色彩平衡滤镜
  if (red !== 0 || green !== 0 || blue !== 0) {
    const colorBalanceFilter = new filters.ColorMatrix({
      matrix: [
        1, 0, 0, 0, red / 100,    // 红色通道调整
        0, 1, 0, 0, green / 100,  // 绿色通道调整
        0, 0, 1, 0, blue / 100,   // 蓝色通道调整
        0, 0, 0, 1, 0             // alpha通道不变
      ],
    });
    (colorBalanceFilter as any).filterId = 'ColorBalance';
    filtersArray.push(colorBalanceFilter);
  }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [red, green, blue]);

  return (
    <div className="adjustment">
      <Typography.Text className="adjustment-text">红色</Typography.Text>
      <Slider 
        min={-50}
        max={50}
        value={red}
        onChange={(value) => setFilter({ colorBalance: { ...colorBalance, red: value as number } })}
        className="red-slider"
      />
      <Typography.Text className="adjustment-value">{red}</Typography.Text>

      <Typography.Text className="adjustment-text">绿色</Typography.Text>
      <Slider 
        min={-50}
        max={50}
        value={green}
        onChange={(value) => setFilter({ colorBalance: { ...colorBalance, green: value as number } })}
        className="green-slider"
      />
      <Typography.Text className="adjustment-value">{green}</Typography.Text>

      <Typography.Text className="adjustment-text">蓝色</Typography.Text>
      <Slider 
        min={-50}
        max={50}
        value={blue}
        onChange={(value) => setFilter({ colorBalance: { ...colorBalance, blue: value as number } })}
        className="blue-slider"
      />
      <Typography.Text className="adjustment-value">{blue}</Typography.Text>
    </div>
  );
};

export default ColorBalanceAdjustment;
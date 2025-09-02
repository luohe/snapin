import { useEffect, useState } from 'react';
import { useInitialization, useImageFilters } from '../../context';
import { Slider, Typography, Radio, Space } from '@arco-design/web-react';
import { Clarity } from '../customFilter/Clarity';

const ClarityAdjustment = () => {
  const { imageObjectRef, fabricCanvasRef } = useInitialization();
  const { imageFilters, setFilter } = useImageFilters();
  const clarity = imageFilters.clarity || 0; // 滑块值：0-100
  const sceneType = imageFilters.claritySceneType || 'auto';

  useEffect(() => {
    if (imageObjectRef.current && fabricCanvasRef.current) {
      const filtersArray = imageObjectRef.current.filters || [];
      
      // 移除现有的清晰度滤镜
      const clarityFilterIndex = filtersArray.findIndex((filter: any) => filter.filterId === 'Clarity');
      if (clarityFilterIndex !== -1) {
        filtersArray.splice(clarityFilterIndex, 1);
      }
      
      if (clarity !== 0) {
        const clarityFilter = new Clarity({
          clarity: clarity / 100, // 转换为0-1的范围
          sceneType: sceneType // 应用场景类型
        });
        (clarityFilter as any).filterId = 'Clarity';
        filtersArray.push(clarityFilter);
      }
      
      imageObjectRef.current.applyFilters(filtersArray);
      fabricCanvasRef.current.renderAll();
    }
  }, [clarity, sceneType]);

  return (
    <div className="adjustment">
      <div className="adjustment-header">
        <Typography.Text className="adjustment-text">
          清晰度
        </Typography.Text>
       
      </div>
      
      <Slider
        min={0}
        max={100}
        value={clarity}
        step={1} // 步长设为1，调节更精细
        onChange={(value) => {
          // 确保value是数字类型（Arco Slider可能返回string）
          setFilter({ clarity: Number(value) });
        }}
        className="clarity-slider"
      />
      <Typography.Text className="adjustment-value">
        {clarity/100}
      </Typography.Text>
      
      {/* <div className="scene-type-selector" style={{ marginTop: '12px' }}>
        <Typography.Text style={{ fontSize: '12px', marginBottom: '4px', display: 'block' }}>
          场景类型
        </Typography.Text>
        <Radio.Group
          type="button"
          name="sceneType"
          value={sceneType}
          onChange={(value) => setFilter({ claritySceneType: value })}
          size="small"
          style={{ width: '100%' }}
        >
          <Space style={{ width: '100%', justifyContent: 'space-between' }}>
            <Radio value="auto">自动</Radio>
            <Radio value="portrait">人像</Radio>
            <Radio value="landscape">风景</Radio>
            <Radio value="text">文字</Radio>
          </Space>
        </Radio.Group>
      </div> */}
    </div>
  );
};

export default ClarityAdjustment;
interface FilterInfo {
  id: string;
  name: string;
  description: string;
  defaultValue: number;
  range: [number, number];
  originRange: [number, number];
}

const filterInfos: FilterInfo[] = [
  {
    id: 'brightness',
    name: '亮度',
    description: '调整图像的整体亮度',
    defaultValue: 0,
    range: [-100, 100],
    originRange: [-1, 1]
  },
  {
    id: 'contrast',
    name: '对比度',
    description: '调整图像的明暗对比',
    defaultValue: 0,
    range: [-100, 100],
    originRange: [-1, 1]
  },
  {
    id: 'exposure',
    name: '曝光',
    description: '调整图像的整体曝光度',
    defaultValue: 0,
    range: [-100, 100],
    originRange: [-1, 1]
  },
  {
    id: 'saturation',
    name: '饱和度',
    description: '调整图像的颜色饱和度',
    defaultValue: 0,
    range: [-100, 100],
    originRange: [-1, 1]
  },
  {
    id: 'temperature',
    name: '色温',
    description: '调整图像的冷暖色调',
    defaultValue: 0,
    range: [-2000, 2000],
    originRange: [0.5, 1.5]
  },
  {
    id: 'tint',
    name: '色调',
    description: '照片微调采用精心调优的组合限制策略，核心参数包括：最大色调旋转角度设置为±22.5°（可调范围±15°-±30°）以控制变化幅度，1.3的非线性指数（范围1.2-1.5）优化滑块响应曲线，0.8的饱和度基础值（范围0.7-0.9）配合±0.2的动态调整范围（±0.1-±0.3）有效防止过饱和。针对用户反馈提供灵活调整方案：若效果偏弱可将最大角度增至±30°，控制不够精细时指数可调至1.4-1.5，颜色过艳则饱和度基础值降至0.75，追求更自然效果则最大角度可降至±18°。',
    defaultValue: 0,
    range: [-50, 50],
    originRange: [-22.5, 22.5]
  },
  {
    id: 'hue',
    name: '色相',
    description: '调整图像的颜色色相',
    defaultValue: 0,
    range: [-180, 180],
    originRange: [-1, 1]
  },
  {
    id: 'lightness',
    name: '明度',
    description: '调整图像的明暗程度',
    defaultValue: 0,
    range: [-100, 100],
    originRange: [-1, 1]
  },
  {
    id: 'shadows',
    name: '阴影',
    description: '调整图像暗部细节',
    defaultValue: 0,
    range: [-50, 50],
    originRange: [-1, 1]
  },
  {
    id: 'highlights',
    name: '高光',
    description: '调整图像亮部细节',
    defaultValue: 0,
    range: [-50, 50],
    originRange: [-1, 1]
  },
  {
    id: 'vibrance',
    name: '鲜艳度',
    description: '智能调整图像的颜色饱和度',
    defaultValue: 0,
    range: [-100, 100],
    originRange: [-1, 1]
  },
  {
    id: 'blur',
    name: '模糊',
    description: '调整图像的模糊程度',
    defaultValue: 0,
    range: [0, 100],
    originRange: [0, 20]
  },
  {
    id: 'sharpen',
    name: '锐化',
    description: '调整图像的清晰度',
    defaultValue: 0,
    range: [0, 100],
    originRange: [0, 2]
  },
  {
    id: 'noise',
    name: '噪点',
    description: '添加图像噪点效果',
    defaultValue: 0,
    range: [0, 100],
    originRange: [0, 1000]
  },
  {
    id: 'pixelate',
    name: '像素化',
    description: '将图像像素化',
    defaultValue: 0,
    range: [0, 50],
    originRange: [1, 50]
  },
  {
    id: 'grayscale',
    name: '黑白',
    description: '将图像转换为黑白',
    defaultValue: 0,
    range: [0, 1],
    originRange: [0, 1]
  },
  {
    id: 'invert',
    name: '反相',
    description: '反转图像颜色',
    defaultValue: 0,
    range: [0, 1],
    originRange: [0, 1]
  },
  {
    id: 'colorBalance',
    name: '色彩平衡',
    description: '调整图像的红绿蓝色彩平衡',
    defaultValue: 0,
    range: [-50, 50],
    originRange: [-1, 1]
  },
  {
    id: 'clarity',
    name: '清晰度',
    description: '增强图像细节和边缘，使图像看起来更加清晰锐利',
    defaultValue: 0,
    range: [0, 100],
    originRange: [0, 1]
  },
  {
    id: 'texture',
    name: '纹理',
    description: '结合轻量化USM和快速导向滤波，增强图像纹理细节，同时保持画面干净',
    defaultValue: 0,
    range: [0, 100],
    originRange: [0, 1]
  }
];

export default filterInfos;
export type { FilterInfo };
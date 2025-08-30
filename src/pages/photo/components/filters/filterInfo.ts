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
    description: '调整图像的绿紫色调',
    defaultValue: 0,
    range: [-50, 50],
    originRange: [-1, 1]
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
    name: '自然饱和度',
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
  }
];

export default filterInfos;
export type { FilterInfo };
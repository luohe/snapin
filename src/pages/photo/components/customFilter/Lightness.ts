import { filters, classRegistry } from 'fabric';
import type { 
  T2DPipelineState, 
  TWebGLUniformLocationMap,
} from 'fabric';
import { fragmentSource } from './shaders/lightness'
import { rgbToHsl, hslToRgb  } from './utils'

export type LightnessInput = number;

/**
 * 明度过滤器参数类型定义
 * @property {number} lightness - 明度调节量，范围 [-1, 1]（-100% 到 +100%）
 * - 正值：增加明度（颜色更亮，保持色相/饱和度）
 * - 负值：降低明度（颜色更暗，保持色相/饱和度）
 * - 0：无调节（中性状态）
 */
export type LightnessOwnProps = {
  lightness: number;
};

/**
 * 明度过滤器默认参数
 */
export const lightnessDefaultValues: LightnessOwnProps = {
  lightness: 0,
};


/**
 * 基于HSL色彩模型的明度过滤器
 * 核心特性：调节明度时严格保持色相（Hue）和饱和度（Saturation）不变
 * 适用场景：专业图像编辑、UI色彩精细化调整
 */
export class Lightness extends filters.BaseFilter<
  'Lightness', 
  LightnessOwnProps
> {
  /** 明度调节量（-1到1） */
  declare lightness: LightnessOwnProps['lightness'];

  /** 过滤器类型标识（Fabric.js 识别用） */
  static type = 'Lightness';

  /** 过滤器默认参数 */
  static defaults = lightnessDefaultValues;

  /** WebGL 着色器uniform变量列表 */
  static uniformLocations = ['uLightness'];

  /**
   * 构造函数
   * @param options - 过滤器参数（可选）
   */
  constructor(options: { lightness?: LightnessInput } = {}) {
    super(options);
    // 初始化参数（默认值兜底）
    this.lightness = options?.lightness ?? lightnessDefaultValues.lightness;
  }

  /**
   * 获取WebGL着色器片段代码
   * @returns GLSL片段着色器代码
   */
  getFragmentSource(): string {
    return fragmentSource;
  }

  /**
   * 2D Canvas 渲染实现（兼容不支持WebGL的环境）
   * @param options - 2D渲染流水线状态（包含图像像素数据）
   */
  applyTo2d({ imageData: { data } }: T2DPipelineState): void {
    // 遍历所有像素（每4个值为一组：R、G、B、A）
    for (let i = 0; i < data.length; i += 4) {
      // 1. 读取RGB通道（转换为0-1范围，便于计算）
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;

      // 2. RGB转HSL
      const [h, s, l] = rgbToHsl(r, g, b);

      // 3. 调节明度（限制在0-1范围）
      const newL = Math.max(0, Math.min(1, l + this.lightness));

      // 4. HSL转RGB（转回0-1范围）
      const [newR, newG, newB] = hslToRgb(h, s, newL);

      // 5. 更新像素数据（转换为0-255范围，四舍五入避免精度丢失）
      data[i] = Math.round(newR * 255);
      data[i + 1] = Math.round(newG * 255);
      data[i + 2] = Math.round(newB * 255);
      // 透明度通道（A）保持不变
    }
  }

  /**
   * 判断过滤器是否处于中性状态（无需应用）
   * @returns true：无调节（lightness=0）；false：需应用调节
   */
  isNeutralState(): boolean {
    return this.lightness === 0;
  }

  /**
   * 向WebGL着色器传递uniform变量数据
   * @param gl - WebGL上下文
   * @param uniformLocations - uniform变量位置映射
   */
  sendUniformData(
    gl: WebGLRenderingContext,
    uniformLocations: TWebGLUniformLocationMap
  ): void {
    gl.uniform1f(uniformLocations.uLightness, this.lightness);
  }
}

// 1. 注册过滤器到Fabric.js类注册表（支持通过类型字符串创建实例）
classRegistry.setClass(Lightness);
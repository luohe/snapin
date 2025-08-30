import { filters, classRegistry } from 'fabric';
import type { 
  T2DPipelineState, 
  TWebGLUniformLocationMap,
} from 'fabric';
import { fragmentSource } from './shaders/exposure';

/**
 * 曝光过滤器参数类型定义
 * @property {number} exposure - 曝光调节量，范围 [-1, 1]（-100% 到 +100%）
 * - 正值：增加曝光（图像更亮，非线性增强）
 * - 负值：降低曝光（图像更暗，非线性减弱）
 * - 0：无调节（中性状态）
 */
export type ExposureOwnProps = {
  exposure: number;
};

/**
 * 曝光过滤器默认参数
 */
export const exposureDefaultValues: ExposureOwnProps = {
  exposure: 0,
};

/**
 * 基于指数函数的曝光过滤器
 * 核心特性：非线性调节图像亮度，模拟真实相机曝光效果
 * 适用场景：摄影后期处理、照片曝光校正
 */
export class Exposure extends filters.BaseFilter<
  'Exposure', 
  ExposureOwnProps
> {
  /** 曝光调节量（-1到1） */
  declare exposure: ExposureOwnProps['exposure'];

  /** 过滤器类型标识（Fabric.js 识别用） */
  static type = 'Exposure';

  /** 过滤器默认参数 */
  static defaults = exposureDefaultValues;

  /** WebGL 着色器uniform变量列表 */
  static uniformLocations = ['uExposure'];

  /**
   * 构造函数
   * @param options - 过滤器参数（可选）
   */
  constructor(options: { exposure?: number } = {}) {
    super(options);
    // 初始化参数（默认值兜底）
    this.exposure = options?.exposure ?? exposureDefaultValues.exposure;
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
    // 计算曝光系数（指数函数模拟曝光效果）
    const exposureFactor = Math.exp(this.exposure * Math.log(2));

    // 遍历所有像素（每4个值为一组：R、G、B、A）
    for (let i = 0; i < data.length; i += 4) {
      // 对RGB通道应用曝光调节
      for (let j = 0; j < 3; j++) {
        // 1. 将颜色值归一化到[0,1]范围
        let value = data[i + j] / 255;
        // 2. 应用曝光调节（指数函数）
        value = value * exposureFactor;
        // 3. 限制在[0,1]范围内
        value = Math.max(0, Math.min(1, value));
        // 4. 转回[0,255]范围并更新
        data[i + j] = Math.round(value * 255);
      }
      // Alpha通道保持不变
    }
  }

  /**
   * 判断过滤器是否处于中性状态（无需应用）
   * @returns true：无调节（exposure=0）；false：需应用调节
   */
  isNeutralState(): boolean {
    return this.exposure === 0;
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
    gl.uniform1f(uniformLocations.uExposure, this.exposure);
  }
}

// 注册过滤器到Fabric.js类注册表（支持通过类型字符串创建实例）
classRegistry.setClass(Exposure);
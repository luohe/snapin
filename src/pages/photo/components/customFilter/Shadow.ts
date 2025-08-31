import { filters, classRegistry } from 'fabric';
import type { 
  T2DPipelineState, 
  TWebGLUniformLocationMap,
} from 'fabric';
import { fragmentSource } from './shaders/shadow';

/**
 * 阴影过滤器参数类型定义（带范围阈值）
 * @property {number} shadowIntensity - 阴影调节强度，范围 [-1, 1]
 * - 正值：提亮阴影区域（非线性增强）
 * - 负值：压暗阴影区域（非线性减弱）
 * - 0：无调节（中性状态）
 * @property {number} shadowMinThreshold - 阴影最小阈值，范围 [0, 1]（默认0.1）
 * - 亮度低于此值的像素被视为最暗区域，不进行调整
 * @property {number} shadowMaxThreshold - 阴影最大阈值，范围 [0, 1]（默认0.4）
 * - 亮度高于此值的像素被视为非阴影区域，不进行调整
 */
export interface ShadowFilterProps {
  shadowIntensity?: number;
  shadowMinThreshold?: number;
  shadowMaxThreshold?: number;
}

/**
 * 阴影过滤器默认参数
 */
const shadowDefaultValues: Required<ShadowFilterProps> = {
  shadowIntensity: 0,
  shadowMinThreshold: 0,
  shadowMaxThreshold: 0.4,
};

/**
 * 基于范围阈值的高级阴影过滤器
 * 核心特性：仅调整指定亮度范围内的像素，保护最暗区域不被调整
 * 适用场景：摄影后期处理、阴影/高光调整、图像细节恢复
 */
export class Shadow extends filters.BaseFilter<"Shadow", ShadowFilterProps> {
  /**
   * 阴影调节强度（-1到1）
   * - 正值：提亮阴影区域
   * - 负值：压暗阴影区域
   * - 0：无调节
   */
  public shadowIntensity: number;

  /**
   * 阴影最小阈值（0-1）
   * - 亮度低于此值的像素被视为最暗区域，不进行调整
   */
  public shadowMinThreshold: number;

  /**
   * 阴影最大阈值（0-1）
   * - 亮度高于此值的像素被视为非阴影区域，不进行调整
   */
  public shadowMaxThreshold: number;

  /**
   * 过滤器类型标识
   */
  static type = 'AdvancedShadow';

  /**
   * 过滤器默认参数
   */
  static defaults = shadowDefaultValues;

  /**
   * WebGL 着色器uniform变量列表
   */
  static uniformLocations = [
    'uShadowIntensity', 
    'uShadowMinThreshold', 
    'uShadowMaxThreshold'
  ];

  /**
   * 构造函数
   * @param options - 过滤器参数（可选）
   */
  constructor(options: ShadowFilterProps = {}) {
    super();
    this.shadowIntensity = options.shadowIntensity ?? shadowDefaultValues.shadowIntensity;
    this.shadowMinThreshold = options.shadowMinThreshold ?? shadowDefaultValues.shadowMinThreshold;
    this.shadowMaxThreshold = options.shadowMaxThreshold ?? shadowDefaultValues.shadowMaxThreshold;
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
    const minThreshold = this.shadowMinThreshold * 255;
    const maxThreshold = this.shadowMaxThreshold * 255;
    const intensity = this.shadowIntensity;
    
    // 遍历所有像素（每4个值为一组：R、G、B、A）
    for (let i = 0; i < data.length; i += 4) {
      // 计算像素亮度（基于人眼感知的加权平均）
      const brightness = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      
      // 判断是否为需要调整的阴影区域（亮度在最小和最大阈值之间）
      if (brightness > minThreshold && brightness < maxThreshold) {
        // 计算阴影区域的影响因子（中间区域影响最大）
        const normalizedBrightness = (brightness - minThreshold) / (maxThreshold - minThreshold);
        const shadowInfluence = 1 - Math.abs(normalizedBrightness - 0.5) * 2;
        
        // 计算阴影调整系数（非线性响应）
        let shadowFactor;
        if (intensity >= 0) {
          // 提亮阴影：使用指数曲线，避免过度提亮
          shadowFactor = 1 + intensity * shadowInfluence * 2;
        } else {
          // 压暗阴影：使用更平缓的曲线，避免过度压暗
          shadowFactor = 1 + intensity * shadowInfluence * 0.5;
        }
        
        // 保存原始颜色比例
        const total = data[i] + data[i + 1] + data[i + 2];
        const rRatio = total > 0 ? data[i] / total : 0.333;
        const gRatio = total > 0 ? data[i + 1] / total : 0.333;
        const bRatio = total > 0 ? data[i + 2] / total : 0.333;
        
        // 计算新的颜色总值
        const newTotal = total * shadowFactor;
        
        // 应用调整，保持颜色比例
        data[i] = this.clamp(newTotal * rRatio);
        data[i + 1] = this.clamp(newTotal * gRatio);
        data[i + 2] = this.clamp(newTotal * bRatio);
      }
      // Alpha通道保持不变
    }
  }
  
  /**
   * 确保值在0-255范围内
   * @param value - 输入值
   * @returns 限制在0-255范围内的值
   */
  private clamp(value: number): number {
    return Math.max(0, Math.min(255, Math.round(value)));
  }

  /**
   * 判断过滤器是否处于中性状态（无需应用）
   * @returns true：无调节（shadowIntensity=0）；false：需应用调节
   */
  isNeutralState(): boolean {
    return this.shadowIntensity === 0;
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
    gl.uniform1f(uniformLocations.uShadowIntensity, this.shadowIntensity);
    gl.uniform1f(uniformLocations.uShadowMinThreshold, this.shadowMinThreshold);
    gl.uniform1f(uniformLocations.uShadowMaxThreshold, this.shadowMaxThreshold);
  }
}

// 注册过滤器到Fabric.js类注册表
classRegistry.setClass(Shadow);
import { filters, classRegistry } from 'fabric';
import type { 
  T2DPipelineState, 
  TWebGLUniformLocationMap,
} from 'fabric';
import { fragmentSource } from './shaders/highlight';

/**
 * 高光过滤器参数类型定义（带范围阈值）
 * @property {number} highlightIntensity - 高光调节强度，范围 [-1, 1]
 * - 正值：提亮高光区域
 * - 负值：压暗高光区域（恢复过曝细节）
 * - 0：无调节（中性状态）
 * @property {number} highlightMinThreshold - 高光最小阈值，范围 [0, 1]（默认0.6）
 * - 亮度高于此值的像素被视为可能的高光区域
 * @property {number} highlightMaxThreshold - 高光最大阈值，范围 [0, 1]（默认0.9）
 * - 亮度高于此值的像素被视为最亮区域，不进行调整（保护镜面高光）
 */
export interface HighlightFilterProps {
  highlightIntensity?: number;
  highlightMinThreshold?: number;
  highlightMaxThreshold?: number;
}

/**
 * 高光过滤器默认参数
 */
const highlightDefaultValues: Required<HighlightFilterProps> = {
  highlightIntensity: 0,
  highlightMinThreshold: 0.6,
  highlightMaxThreshold: 0.9,
};

/**
 * 基于范围阈值的高级高光过滤器
 * 核心特性：仅调整指定亮度范围内的像素，保护最亮区域不被调整
 * 适用场景：摄影后期处理、高光恢复、防止过曝
 */
export class Highlight extends filters.BaseFilter<"Highlight", HighlightFilterProps> {
  /**
   * 高光调节强度（-1到1）
   * - 正值：提亮高光区域
   * - 负值：压暗高光区域（恢复过曝细节）
   * - 0：无调节
   */
  public highlightIntensity: number;

  /**
   * 高光最小阈值（0-1）
   * - 亮度高于此值的像素被视为可能的高光区域
   */
  public highlightMinThreshold: number;

  /**
   * 高光最大阈值（0-1）
   * - 亮度高于此值的像素被视为最亮区域，不进行调整
   */
  public highlightMaxThreshold: number;

  /**
   * 过滤器类型标识
   */
  static type = 'AdvancedHighlight';

  /**
   * 过滤器默认参数
   */
  static defaults = highlightDefaultValues;

  /**
   * WebGL 着色器uniform变量列表
   */
  static uniformLocations = [
    'uHighlightIntensity', 
    'uHighlightMinThreshold', 
    'uHighlightMaxThreshold'
  ];

  /**
   * 构造函数
   * @param options - 过滤器参数（可选）
   */
  constructor(options: HighlightFilterProps = {}) {
    super();
    this.highlightIntensity = options.highlightIntensity ?? highlightDefaultValues.highlightIntensity;
    this.highlightMinThreshold = options.highlightMinThreshold ?? highlightDefaultValues.highlightMinThreshold;
    this.highlightMaxThreshold = options.highlightMaxThreshold ?? highlightDefaultValues.highlightMaxThreshold;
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
    const minThreshold = this.highlightMinThreshold * 255;
    const maxThreshold = this.highlightMaxThreshold * 255;
    const intensity = this.highlightIntensity;
    
    // 遍历所有像素（每4个值为一组：R、G、B、A）
    for (let i = 0; i < data.length; i += 4) {
      // 计算像素亮度（基于人眼感知的加权平均）
      const brightness = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      
      // 判断是否为需要调整的高光区域（亮度在最小和最大阈值之间）
      if (brightness > minThreshold && brightness < maxThreshold) {
        // 计算高光区域的影响因子（中间区域影响最大）
        const normalizedBrightness = (brightness - minThreshold) / (maxThreshold - minThreshold);
        const highlightInfluence = 1 - Math.abs(normalizedBrightness - 0.5) * 2;
        
        // 计算高光调整系数（非线性响应）
        let highlightFactor;
        if (intensity >= 0) {
          // 提亮高光：使用更平缓的曲线，避免过度提亮
          highlightFactor = 1 + intensity * highlightInfluence * 0.5;
        } else {
          // 压暗高光：使用更明显的曲线，有效恢复细节
          highlightFactor = 1 + intensity * highlightInfluence * 2.0;
        }
        
        // 保存原始颜色比例
        const total = data[i] + data[i + 1] + data[i + 2];
        const rRatio = total > 0 ? data[i] / total : 0.333;
        const gRatio = total > 0 ? data[i + 1] / total : 0.333;
        const bRatio = total > 0 ? data[i + 2] / total : 0.333;
        
        // 计算新的颜色总值
        const newTotal = total * highlightFactor;
        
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
   * @returns true：无调节（highlightIntensity=0）；false：需应用调节
   */
  isNeutralState(): boolean {
    return this.highlightIntensity === 0;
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
    gl.uniform1f(uniformLocations.uHighlightIntensity, this.highlightIntensity);
    gl.uniform1f(uniformLocations.uHighlightMinThreshold, this.highlightMinThreshold);
    gl.uniform1f(uniformLocations.uHighlightMaxThreshold, this.highlightMaxThreshold);
  }
}

// 注册过滤器到Fabric.js类注册表
classRegistry.setClass(Highlight);
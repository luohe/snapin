import { filters, classRegistry } from 'fabric';
import type { 
  T2DPipelineState, 
  TWebGLUniformLocationMap,
} from 'fabric';

const SHADER_UTILS = `
  // 色相转RGB分量
  float hue2rgb(float p, float q, float t) {
    if (t < 0.0) t += 1.0;
    if (t > 1.0) t -= 1.0;
    if (t < 1.0/6.0) return p + (q - p) * 6.0 * t;
    if (t < 1.0/2.0) return q;
    if (t < 2.0/3.0) return p + (q - p) * (2.0/3.0 - t) * 6.0;
    return p;
  }

  // RGB转HSL
  vec3 rgbToHsl(vec3 color) {
    float maxVal = max(color.r, max(color.g, color.b));
    float minVal = min(color.r, min(color.g, color.b));
    float h = 0.0, s = 0.0, l = (maxVal + minVal) / 2.0;
    
    if (maxVal != minVal) {
      float d = maxVal - minVal;
      s = l > 0.5 ? d / (2.0 - maxVal - minVal) : d / (maxVal + minVal);
      
      if (maxVal == color.r) {
        h = (color.g - color.b) / d + (color.g < color.b ? 6.0 : 0.0);
      } else if (maxVal == color.g) {
        h = (color.b - color.r) / d + 2.0;
      } else {
        h = (color.r - color.g) / d + 4.0;
      }
      h /= 6.0;
    }
    return vec3(h, s, l);
  }

  // HSL转RGB
  vec3 hslToRgb(vec3 hsl) {
    float h = hsl.x, s = hsl.y, l = hsl.z;
    vec3 color = vec3(l);
    
    if (s > 0.0) {
      float q = l < 0.5 ? l * (1.0 + s) : l + s - l * s;
      float p = 2.0 * l - q;
      
      color.r = hue2rgb(p, q, h + 1.0/3.0);
      color.g = hue2rgb(p, q, h);
      color.b = hue2rgb(p, q, h - 1.0/3.0);
    }
    return color;
  }
`;

// WebGL 着色器代码：纹理滤镜实现（修复类型错误）
export const fragmentSource = `
  precision highp float;
  uniform sampler2D uTexture;      // 输入纹理（原始图像）
  uniform float uTextureIntensity; // 纹理增强强度，范围 [0, 1]
  uniform float uRadius;          // 导向滤波窗口半径，范围 [1, 10]
  uniform float uEpsilon;         // 导向滤波正则化参数，范围 [0.001, 0.1]
  uniform float uUSMAmount;       // USM增强系数，范围 [0.5, 2.0]
  uniform float uBoxBlurRadius;   // 盒滤波半径，范围 [1, 5]
  uniform vec2 uTextureSize;      // 纹理尺寸（宽度，高度）
  uniform float uNoiseSuppressionLevel; // 噪声抑制水平，范围 [0, 1]
  varying vec2 vTexCoord;         // 纹理坐标（插值后）
  
  ${SHADER_UTILS}
  
  // 获取像素大小
  vec2 getTexelSize() {
    return vec2(1.0 / uTextureSize.x, 1.0 / uTextureSize.y);
  }
  
  // 轻量化盒滤波实现（修复类型错误）
  vec4 fastBoxBlur(sampler2D texture, vec2 texCoord, float radius) {
    vec2 texelSize = getTexelSize();
    // 先将半径限制在有效范围，再转换为整型
    float clampedRadius = clamp(radius, 1.0, 5.0);
    int r = int(clampedRadius);
    
    vec4 sum = vec4(0.0);
    float totalWeight = 0.0;
    
    // 中心像素权重更高
    float centerWeight = 1.5;
    sum += texture2D(texture, texCoord) * centerWeight;
    totalWeight += centerWeight;
    
    // 简单矩形窗口采样
    for (int y = -5; y <= 5; y++) {
      if (y > r || y < -r) continue;
      
      for (int x = -5; x <= 5; x++) {
        if (x > r || x < -r || (x == 0 && y == 0)) continue;
        
        // 距离越近权重越高
        float weight = 1.0 - (length(vec2(x, y)) / float(r));
        vec2 offset = vec2(float(x), float(y)) * texelSize;
        sum += texture2D(texture, texCoord + offset) * weight;
        totalWeight += weight;
      }
    }
    
    return sum / max(totalWeight, 0.001);
  }
  
  // 快速导向滤波实现（修复类型错误）
  vec3 fastGuidedFilter(sampler2D texture, vec2 texCoord, float radius, float epsilon, 
                       vec3 guideColor, vec3 inputColor) {
    vec2 texelSize = getTexelSize();
    // 先将半径限制在有效范围，再转换为整型
    float clampedRadius = clamp(radius, 1.0, 10.0);
    int r = int(clampedRadius);
    
    // 计算局部均值
    vec3 meanI = vec3(0.0); // 输入颜色均值
    vec3 meanG = vec3(0.0); // 引导颜色均值
    vec3 meanIG = vec3(0.0); // 输入*引导均值
    vec3 meanGG = vec3(0.0); // 引导*引导均值
    float totalWeight = 0.0;
    
    for (int y = -10; y <= 10; y++) {
      if (y > r || y < -r) continue;
      
      for (int x = -10; x <= 10; x++) {
        if (x > r || x < -r) continue;
        
        float weight = 1.0 - (length(vec2(x, y)) / float(r));
        vec2 offset = vec2(float(x), float(y)) * texelSize;
        vec3 g = texture2D(texture, texCoord + offset).rgb;
        vec3 i = inputColor;
        
        meanI += i * weight;
        meanG += g * weight;
        meanIG += i * g * weight;
        meanGG += g * g * weight;
        totalWeight += weight;
      }
    }
    
    float invWeight = 1.0 / max(totalWeight, 0.001);
    meanI *= invWeight;
    meanG *= invWeight;
    meanIG *= invWeight;
    meanGG *= invWeight;
    
    // 计算导向滤波系数
    vec3 a = (meanIG - meanI * meanG) / (meanGG - meanG * meanG + epsilon);
    vec3 b = meanI - a * meanG;
    
    // 计算输出
    return a * guideColor + b;
  }
  
  void main() {
    vec4 color = texture2D(uTexture, vTexCoord);
    
    // 强度为0时直接返回原图
    if (uTextureIntensity <= 0.001) {
      gl_FragColor = color;
      return;
    }
    
    // 计算亮度
    float luminance = dot(color.rgb, vec3(0.299, 0.587, 0.114));
    
    // 1. 轻量化USM：使用盒滤波提取细节
    vec4 blurred = fastBoxBlur(uTexture, vTexCoord, uBoxBlurRadius);
    vec3 detail = color.rgb - blurred.rgb; // 提取高频细节
    
    // 2. 自适应细节增强：基于噪声水平调整增强强度
    float noiseLevel = clamp(length(detail) * 3.0, 0.0, 1.0);
    float adaptiveAmount = uUSMAmount * (1.0 - noiseLevel * uNoiseSuppressionLevel);
    vec3 enhancedDetail = detail * adaptiveAmount * uTextureIntensity;
    
    // 3. 应用细节增强，同时保护亮度
    vec3 enhancedColor = color.rgb + enhancedDetail;
    
    // 4. 快速导向滤波：平滑噪声同时保留增强的纹理
    vec3 filteredColor = fastGuidedFilter(
      uTexture, vTexCoord, 
      uRadius, uEpsilon, 
      color.rgb, enhancedColor
    );
    
    // 5. 亮度保护机制：确保不会变暗
    float enhancedLuminance = dot(enhancedColor, vec3(0.299, 0.587, 0.114));
    float filteredLuminance = dot(filteredColor, vec3(0.299, 0.587, 0.114));
    
    // 确保滤波后的亮度不低于原图
    float finalLuminance = mix(luminance, filteredLuminance, uTextureIntensity);
    finalLuminance = max(finalLuminance, luminance * 0.95); // 亮度下限保护
    
    // 6. 调整色彩以匹配最终亮度
    float luminanceRatio = finalLuminance / max(filteredLuminance, 0.001);
    vec3 finalColor = filteredColor * luminanceRatio;
    
    // 7. 暗部增强：对暗区域额外提亮
    float darkBoost = smoothstep(0.0, 0.5, 0.5 - luminance) * 0.15 * uTextureIntensity;
    finalColor += darkBoost;
    
    // 限制颜色范围
    finalColor = clamp(finalColor, 0.0, 1.0);
    gl_FragColor = vec4(finalColor, color.a);
  }
`;

/**
 * 纹理滤镜参数类型定义
 */
export interface TextureFilterProps {
  textureIntensity?: number;
  radius?: number;
  epsilon?: number;
  usmAmount?: number;
  boxBlurRadius?: number;
  noiseSuppressionLevel?: number;
}

/**
 * 纹理滤镜默认参数
 */
const textureDefaultValues: Required<TextureFilterProps> = {
  textureIntensity: 0,
  radius: 3,
  epsilon: 0.03,
  usmAmount: 1.2,
  boxBlurRadius: 2,
  noiseSuppressionLevel: 0.5
};

/**
 * 纹理滤镜：结合轻量化USM和快速导向滤波
 */
export class Texture extends filters.BaseFilter<"Texture", TextureFilterProps> {
  public textureIntensity: number;
  public radius: number;
  public epsilon: number;
  public usmAmount: number;
  public boxBlurRadius: number;
  public noiseSuppressionLevel: number;

  /** 纹理滤镜过滤器类型标识 */
  static type = 'Texture';
  
  /** 过滤器默认参数 */
  static defaults = textureDefaultValues;
  
  /** WebGL着色器uniform变量列表 */
  static uniformLocations = [
    'uTextureIntensity', 
    'uRadius', 
    'uEpsilon', 
    'uUSMAmount', 
    'uBoxBlurRadius',
    'uTextureSize',
    'uNoiseSuppressionLevel'
  ];

  /**
   * 构造函数
   * @param options - 过滤器参数
   */
  constructor(options: TextureFilterProps = {}) {
    super();
    this.textureIntensity = options.textureIntensity ?? textureDefaultValues.textureIntensity;
    this.radius = options.radius ?? textureDefaultValues.radius;
    this.epsilon = options.epsilon ?? textureDefaultValues.epsilon;
    this.usmAmount = options.usmAmount ?? textureDefaultValues.usmAmount;
    this.boxBlurRadius = options.boxBlurRadius ?? textureDefaultValues.boxBlurRadius;
    this.noiseSuppressionLevel = options.noiseSuppressionLevel ?? textureDefaultValues.noiseSuppressionLevel;
  }

  /**
   * 获取WebGL着色器片段代码
   * @returns GLSL片段着色器代码
   */
  getFragmentSource(): string {
    return fragmentSource;
  }

  /**
   * 执行快速盒滤波（用于2D Canvas实现）
   */
  private applyFastBoxBlur(srcData: Uint8ClampedArray, dstData: Uint8ClampedArray, width: number, height: number, radius: number): void {
    const r = Math.floor(clamp(radius, 1, 5));
    const radiusSq = r * r;
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        let sumR = 0, sumG = 0, sumB = 0;
        let totalWeight = 0;
        
        // 中心像素权重
        const centerWeight = 1.5;
        sumR += srcData[idx] * centerWeight;
        sumG += srcData[idx + 1] * centerWeight;
        sumB += srcData[idx + 2] * centerWeight;
        totalWeight += centerWeight;
        
        // 周围像素采样
        for (let ky = Math.max(0, y - r); ky <= Math.min(height - 1, y + r); ky++) {
          for (let kx = Math.max(0, x - r); kx <= Math.min(width - 1, x + r); kx++) {
            if (kx === x && ky === y) continue;
            
            const dx = kx - x;
            const dy = ky - y;
            const weight = 1.0 - (Math.sqrt(dx * dx + dy * dy) / r);
            
            const kidx = (ky * width + kx) * 4;
            sumR += srcData[kidx] * weight;
            sumG += srcData[kidx + 1] * weight;
            sumB += srcData[kidx + 2] * weight;
            totalWeight += weight;
          }
        }
        
        const invWeight = 1.0 / Math.max(totalWeight, 0.001);
        dstData[idx] = Math.round(sumR * invWeight);
        dstData[idx + 1] = Math.round(sumG * invWeight);
        dstData[idx + 2] = Math.round(sumB * invWeight);
        dstData[idx + 3] = srcData[idx + 3]; // 保留alpha通道
      }
    }
  }

  /**
   * 2D Canvas 渲染实现（兼容不支持WebGL的环境）
   */
  applyTo2d({ imageData: { data, width, height } }: T2DPipelineState): void {
    if (this.isNeutralState()) return;
    
    const srcData = new Uint8ClampedArray(data);
    const blurData = new Uint8ClampedArray(data.length);
    
    // 1. 应用盒滤波
    this.applyFastBoxBlur(srcData, blurData, width, height, this.boxBlurRadius);
    
    // 2. 提取并增强细节
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        
        // 计算原始颜色和模糊颜色
        const r = srcData[idx];
        const g = srcData[idx + 1];
        const b = srcData[idx + 2];
        const a = srcData[idx + 3];
        
        const blurR = blurData[idx];
        const blurG = blurData[idx + 1];
        const blurB = blurData[idx + 2];
        
        // 提取细节
        const detailR = r - blurR;
        const detailG = g - blurG;
        const detailB = b - blurB;
        
        // 计算噪声水平
        const noiseLevel = Math.min(Math.max(0, (Math.abs(detailR) + Math.abs(detailG) + Math.abs(detailB)) / 765), 1);
        const adaptiveAmount = this.usmAmount * (1.0 - noiseLevel * this.noiseSuppressionLevel);
        
        // 增强细节
        const enhancedR = r + detailR * adaptiveAmount * this.textureIntensity;
        const enhancedG = g + detailG * adaptiveAmount * this.textureIntensity;
        const enhancedB = b + detailB * adaptiveAmount * this.textureIntensity;
        
        // 亮度保护
        const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
        const enhancedLuminance = 0.299 * enhancedR + 0.587 * enhancedG + 0.114 * enhancedB;
        const finalLuminance = Math.max(enhancedLuminance, luminance * 0.95);
        const luminanceRatio = finalLuminance / Math.max(enhancedLuminance, 1);
        
        // 暗部增强
        const darkBoost = Math.min(1, Math.max(0, (0.5 - luminance / 255) / 0.5)) * 38 * this.textureIntensity;
        
        // 最终颜色
        data[idx] = clamp(Math.round(enhancedR * luminanceRatio + darkBoost), 0, 255);
        data[idx + 1] = clamp(Math.round(enhancedG * luminanceRatio + darkBoost), 0, 255);
        data[idx + 2] = clamp(Math.round(enhancedB * luminanceRatio + darkBoost), 0, 255);
        data[idx + 3] = a;
      }
    }
  }

  /**
   * 发送uniform变量数据到WebGL着色器
   */
  sendUniformData(
    gl: WebGLRenderingContext,
    uniformLocations: TWebGLUniformLocationMap
  ): void {
    gl.uniform1f(uniformLocations.uTextureIntensity, this.textureIntensity);
    gl.uniform1f(uniformLocations.uRadius, this.radius);
    gl.uniform1f(uniformLocations.uEpsilon, this.epsilon);
    gl.uniform1f(uniformLocations.uUSMAmount, this.usmAmount);
    gl.uniform1f(uniformLocations.uBoxBlurRadius, this.boxBlurRadius);
    gl.uniform1f(uniformLocations.uNoiseSuppressionLevel, this.noiseSuppressionLevel);
    
    const canvas = gl.canvas as HTMLCanvasElement;
    gl.uniform2f(
      uniformLocations.uTextureSize,
      canvas.width,
      canvas.height
    );
  }

  /**
   * 判断过滤器是否处于中性状态（无需应用）
   */
  isNeutralState(): boolean {
    return this.textureIntensity === 0 || this.textureIntensity < 0.001;
  }
}

// 辅助函数：限制值在范围内
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// 注册过滤器到Fabric.js类注册表
classRegistry.setClass(Texture);

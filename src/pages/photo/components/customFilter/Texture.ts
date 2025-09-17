import { filters, classRegistry } from 'fabric';
import type { 
  T2DPipelineState, 
  TWebGLUniformLocationMap,
} from 'fabric';

// WebGL 着色器代码：基于导向滤波的纹理滤镜实现
export const fragmentSource = `
  precision mediump float;
  uniform sampler2D uTexture;
  uniform vec2 uTextureSize;
  uniform float uTextureStrength;    // 纹理强度 [-1.0, 1.0]
  uniform float uRadius;             // 导向滤波半径 [1.0, 10.0]
  uniform float uEpsilon;            // 导向滤波正则化参数 [0.001, 0.1]
  varying vec2 vTexCoord;

  // 计算亮度
  float luminance(vec3 color) {
    return dot(color, vec3(0.299, 0.587, 0.114));
  }

  // 边缘感知的导向滤波函数（优化边缘过渡平滑性）
  vec3 guidedFilterCore(vec2 coord, float radius, float epsilon) {
    vec2 texelSize = 1.0 / uTextureSize;
    vec3 originalColor = texture2D(uTexture, coord).rgb;
    float guide = luminance(originalColor);
    
    float meanGuide = 0.0;
    vec3 meanColor = vec3(0.0);
    float totalWeight = 0.0;
    
    // 使用7x7窗口，更大的滤波范围提供更平滑的过渡
    for (int dy = -3; dy <= 3; dy++) {
      for (int dx = -3; dx <= 3; dx++) {
        float distance = length(vec2(float(dx), float(dy)));
        if (distance > 3.5) continue; // 圆形窗口
        
        vec2 offset = vec2(float(dx), float(dy)) * texelSize * radius * 0.3;
        vec2 sampleCoord = coord + offset;
        
        if (sampleCoord.x >= 0.0 && sampleCoord.x <= 1.0 && 
            sampleCoord.y >= 0.0 && sampleCoord.y <= 1.0) {
          vec3 sampleColor = texture2D(uTexture, sampleCoord).rgb;
          float sampleGuide = luminance(sampleColor);
          
          // 边缘感知权重：结合距离权重和亮度相似性权重
          float spatialWeight = exp(-distance * distance * 0.3); // 更平缓的空间衰减
          float lumDiff = abs(sampleGuide - guide);
          float similarityWeight = exp(-lumDiff * lumDiff * 10.0); // 亮度相似性权重
          float combinedWeight = spatialWeight * similarityWeight;
          
          meanGuide += sampleGuide * combinedWeight;
          meanColor += sampleColor * combinedWeight;
          totalWeight += combinedWeight;
        }
      }
    }
    
    if (totalWeight > 0.0) {
      meanGuide /= totalWeight;
      meanColor /= totalWeight;
    }
    
    float varGuide = 0.0;
    vec3 covGuideColor = vec3(0.0);
    totalWeight = 0.0;
    
    for (int dy = -3; dy <= 3; dy++) {
      for (int dx = -3; dx <= 3; dx++) {
        float distance = length(vec2(float(dx), float(dy)));
        if (distance > 3.5) continue;
        
        vec2 offset = vec2(float(dx), float(dy)) * texelSize * radius * 0.3;
        vec2 sampleCoord = coord + offset;
        
        if (sampleCoord.x >= 0.0 && sampleCoord.x <= 1.0 && 
            sampleCoord.y >= 0.0 && sampleCoord.y <= 1.0) {
          vec3 sampleColor = texture2D(uTexture, sampleCoord).rgb;
          float sampleGuide = luminance(sampleColor);
          
          float spatialWeight = exp(-distance * distance * 0.3);
          float lumDiff = abs(sampleGuide - guide);
          float similarityWeight = exp(-lumDiff * lumDiff * 10.0);
          float combinedWeight = spatialWeight * similarityWeight;
          
          float guideDiff = sampleGuide - meanGuide;
          
          varGuide += guideDiff * guideDiff * combinedWeight;
          covGuideColor += guideDiff * (sampleColor - meanColor) * combinedWeight;
          totalWeight += combinedWeight;
        }
      }
    }
    
    if (totalWeight > 0.0) {
      varGuide /= totalWeight;
      covGuideColor /= totalWeight;
    }
    
    vec3 a = covGuideColor / (varGuide + epsilon);
    vec3 b = meanColor - a * meanGuide;
    
    return a * guide + b;
  }
  
  // 改进的多尺度导向滤波算法
  vec3 improvedGuidedFilter(vec2 coord, float radius, float epsilon) {
    vec2 texelSize = 1.0 / uTextureSize;
    vec3 originalColor = texture2D(uTexture, coord).rgb;
    float guide = luminance(originalColor);
    
    // 自适应epsilon：根据局部方差调整
    float localVar = 0.0;
    float tempMean = 0.0;
    float tempCount = 0.0;
    
    // 先计算局部方差用于自适应epsilon
    for (int dy = -1; dy <= 1; dy++) {
      for (int dx = -1; dx <= 1; dx++) {
        vec2 offset = vec2(float(dx), float(dy)) * texelSize * radius;
        vec2 sampleCoord = coord + offset;
        
        if (sampleCoord.x >= 0.0 && sampleCoord.x <= 1.0 && 
            sampleCoord.y >= 0.0 && sampleCoord.y <= 1.0) {
          float sampleLum = luminance(texture2D(uTexture, sampleCoord).rgb);
          tempMean += sampleLum;
          tempCount += 1.0;
        }
      }
    }
    
    if (tempCount > 0.0) {
      tempMean /= tempCount;
      
      for (int dy = -1; dy <= 1; dy++) {
        for (int dx = -1; dx <= 1; dx++) {
          vec2 offset = vec2(float(dx), float(dy)) * texelSize * radius;
          vec2 sampleCoord = coord + offset;
          
          if (sampleCoord.x >= 0.0 && sampleCoord.x <= 1.0 && 
              sampleCoord.y >= 0.0 && sampleCoord.y <= 1.0) {
            float sampleLum = luminance(texture2D(uTexture, sampleCoord).rgb);
            float diff = sampleLum - tempMean;
            localVar += diff * diff;
          }
        }
      }
      localVar /= tempCount;
    }
    
    // 自适应epsilon：边缘区域使用更大的epsilon保护细节
    float adaptiveEpsilon = epsilon + localVar * 0.1;
    
    // 多尺度处理：结合不同尺度的滤波结果
    vec3 result1 = guidedFilterCore(coord, radius * 0.7, adaptiveEpsilon * 0.5);
    vec3 result2 = guidedFilterCore(coord, radius * 1.0, adaptiveEpsilon);
    vec3 result3 = guidedFilterCore(coord, radius * 1.3, adaptiveEpsilon * 2.0);
    
    // 加权融合多尺度结果
    return result1 * 0.3 + result2 * 0.4 + result3 * 0.3;
  }

  void main() {
    vec3 originalColor = texture2D(uTexture, vTexCoord).rgb;
    
    if (abs(uTextureStrength) < 0.05) {
      gl_FragColor = vec4(originalColor, 1.0);
      return;
    }
    
    // 使用改进的多尺度导向滤波进行细节分层处理
    vec3 filteredColor = improvedGuidedFilter(vTexCoord, uRadius, uEpsilon);
    
    // 计算细节层（原图 - 导向滤波结果）
    vec3 details = originalColor - filteredColor;
    
    // 极度温和的细节增强，专门消除白色条纹
    float detailStrength = 6.0;
    
    // 高频噪声抑制：检测并抑制可能导致条纹的高频成分
    float detailMagnitude = length(details);
    float noiseThreshold = 0.02; // 高频噪声阈值
    
    if (detailMagnitude > noiseThreshold) {
      // 对高频细节进行衰减
      float attenuationFactor = noiseThreshold / detailMagnitude;
      details = details * attenuationFactor;
    }
    
    // 根据局部亮度大幅降低增强强度，特别保护亮区
    float localLum = luminance(originalColor);
    float adaptiveStrength = detailStrength * (1.0 - smoothstep(0.5, 0.9, localLum));
    
    details = details * adaptiveStrength;
    
    // 应用纹理调整
    vec3 enhancedColor = originalColor + details * uTextureStrength;
    
    // 严格防止溢出，避免白色条纹
    enhancedColor = clamp(enhancedColor, 0.0, 0.98); // 留出安全边界
    
    gl_FragColor = vec4(enhancedColor, 1.0);
  }
`;

/**
 * 纹理滤镜参数类型定义
 * @property {number} textureStrength - 纹理强度，范围 [-1.0, 1.0]，负值减弱纹理，正值增强纹理
 * @property {number} radius - 导向滤波半径，范围 [1.0, 10.0]，控制处理的细节尺度
 * @property {number} epsilon - 导向滤波正则化参数，范围 [0.001, 0.1]，控制边缘保护强度
 */
export interface TextureFilterProps {
  textureStrength?: number;
  radius?: number;
  epsilon?: number;
}

/**
 * 纹理滤镜默认参数
 */
const textureDefaultValues: Required<TextureFilterProps> = {
  textureStrength: 0.0,
  radius: 3.0,
  epsilon: 0.02
};

/**
 * 纹理滤镜：基于导向滤波的细节分层处理
 * 核心特性：
 * 1. 导向滤波 - 在保留边缘的前提下，对指定区域进行平滑或细节提取
 * 2. 细节分层 - 将图像分解为基础层和细节层，只对细节层进行处理
 * 3. 边缘保护 - 通过导向滤波的正则化参数控制边缘保护强度
 */
export class Texture extends filters.BaseFilter<"Texture", TextureFilterProps> {
  /** 纹理强度 */
  public textureStrength: number;
  
  /** 导向滤波半径 */
  public radius: number;
  
  /** 导向滤波正则化参数 */
  public epsilon: number;

  /** 纹理滤镜过滤器类型标识 */
  static type = 'Texture';
  
  /** 过滤器默认参数 */
  static defaults = textureDefaultValues;
  
  /** WebGL着色器uniform变量列表 */
  static uniformLocations = [
    'uTextureStrength',
    'uRadius',
    'uEpsilon',
    'uTextureSize'
  ];

  /**
   * 构造函数
   * @param options - 过滤器参数
   */
  constructor(options: TextureFilterProps = {}) {
    super();
    this.textureStrength = options.textureStrength ?? textureDefaultValues.textureStrength;
    this.radius = options.radius ?? textureDefaultValues.radius;
    this.epsilon = options.epsilon ?? textureDefaultValues.epsilon;
  }

  /**
   * 获取WebGL着色器片段代码
   * @returns GLSL片段着色器代码
   */
  getFragmentSource(): string {
    return fragmentSource;
  }

  /**
   * 导向滤波算法实现（2D Canvas版本）
   */
  private guidedFilter(data: Uint8ClampedArray, width: number, height: number, x: number, y: number): [number, number, number] {
    const radius = Math.floor(this.radius);
    const epsilon = this.epsilon;
    
    // 获取像素亮度
    const getLuminance = (px: number, py: number): number => {
      const clampedX = Math.max(0, Math.min(width - 1, px));
      const clampedY = Math.max(0, Math.min(height - 1, py));
      const idx = (clampedY * width + clampedX) * 4;
      return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    };
    
    // 获取像素颜色
    const getColor = (px: number, py: number): [number, number, number] => {
      const clampedX = Math.max(0, Math.min(width - 1, px));
      const clampedY = Math.max(0, Math.min(height - 1, py));
      const idx = (clampedY * width + clampedX) * 4;
      return [data[idx], data[idx + 1], data[idx + 2]];
    };
    
    const guide = getLuminance(x, y);
    
    // 计算窗口内的统计量
    let meanGuide = 0;
    let meanR = 0, meanG = 0, meanB = 0;
    let count = 0;
    
    // 第一次遍历：计算均值
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const px = x + dx * radius;
        const py = y + dy * radius;
        
        if (px >= 0 && px < width && py >= 0 && py < height) {
          const sampleGuide = getLuminance(px, py);
          const [r, g, b] = getColor(px, py);
          
          meanGuide += sampleGuide;
          meanR += r;
          meanG += g;
          meanB += b;
          count++;
        }
      }
    }
    
    if (count === 0) {
      const [r, g, b] = getColor(x, y);
      return [r, g, b];
    }
    
    meanGuide /= count;
    meanR /= count;
    meanG /= count;
    meanB /= count;
    
    // 第二次遍历：计算方差和协方差
    let varGuide = 0;
    let covGuideR = 0, covGuideG = 0, covGuideB = 0;
    
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const px = x + dx * radius;
        const py = y + dy * radius;
        
        if (px >= 0 && px < width && py >= 0 && py < height) {
          const sampleGuide = getLuminance(px, py);
          const [r, g, b] = getColor(px, py);
          
          const guideDiff = sampleGuide - meanGuide;
          varGuide += guideDiff * guideDiff;
          covGuideR += guideDiff * (r - meanR);
          covGuideG += guideDiff * (g - meanG);
          covGuideB += guideDiff * (b - meanB);
        }
      }
    }
    
    varGuide /= count;
    covGuideR /= count;
    covGuideG /= count;
    covGuideB /= count;
    
    // 导向滤波系数
    const aR = covGuideR / (varGuide + epsilon);
    const aG = covGuideG / (varGuide + epsilon);
    const aB = covGuideB / (varGuide + epsilon);
    
    const bR = meanR - aR * meanGuide;
    const bG = meanG - aG * meanGuide;
    const bB = meanB - aB * meanGuide;
    
    // 应用导向滤波
    return [
      aR * guide + bR,
      aG * guide + bG,
      aB * guide + bB
    ];
  }

  /**
   * 2D Canvas 渲染实现（兼容不支持WebGL的环境）
   */
  applyTo2d({ imageData: { data, width, height } }: T2DPipelineState): void {
    console.log(this.textureStrength);
    if (Math.abs(this.textureStrength) < 0.0001) return;
    
    // 创建原始数据的副本
    const originalData = new Uint8ClampedArray(data);
    
    // 处理每个像素
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        
        // 获取原始颜色
        const originalR = originalData[idx];
        const originalG = originalData[idx + 1];
        const originalB = originalData[idx + 2];
        
        // 使用导向滤波获取滤波后的颜色
        const [filteredR, filteredG, filteredB] = this.guidedFilter(originalData, width, height, x, y);
        
        // 计算细节层（原图 - 导向滤波结果）
        let detailR = originalR - filteredR;
        let detailG = originalG - filteredG;
        let detailB = originalB - filteredB;
        
        // 极度温和的细节增强，专门消除白色条纹
        const detailStrength = 1.5;
        
        // 高频噪声抑制：检测并抑制可能导致条纹的高频成分
        const detailMagnitude = Math.sqrt(detailR * detailR + detailG * detailG + detailB * detailB);
        const noiseThreshold = 5.1; // 高频噪声阈值 (0.02 * 255)
        
        if (detailMagnitude > noiseThreshold) {
          // 对高频细节进行衰减
          const attenuationFactor = noiseThreshold / detailMagnitude;
          detailR *= attenuationFactor;
          detailG *= attenuationFactor;
          detailB *= attenuationFactor;
        }
        
        // 根据局部亮度大幅降低增强强度，特别保护亮区
        const localLum = 0.299 * originalR + 0.587 * originalG + 0.114 * originalB;
        const adaptiveStrength = detailStrength * (1.0 - Math.max(0, Math.min(1, (localLum - 127.5) / 102))); // smoothstep(0.5, 0.9, localLum/255)
        
        detailR *= adaptiveStrength;
        detailG *= adaptiveStrength;
        detailB *= adaptiveStrength;
        
        // 应用纹理调整
        const enhancedR = originalR + detailR * this.textureStrength;
        const enhancedG = originalG + detailG * this.textureStrength;
        const enhancedB = originalB + detailB * this.textureStrength;
        
        // 严格防止溢出，避免白色条纹
        data[idx] = Math.max(0, Math.min(249.9, enhancedR)); // 留出安全边界
        data[idx + 1] = Math.max(0, Math.min(249.9, enhancedG));
        data[idx + 2] = Math.max(0, Math.min(249.9, enhancedB));
        // Alpha通道保持不变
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
    gl.uniform1f(uniformLocations.uTextureStrength, this.textureStrength);
    gl.uniform1f(uniformLocations.uRadius, this.radius);
    gl.uniform1f(uniformLocations.uEpsilon, this.epsilon);
    
    // 获取并传递纹理尺寸
    const canvas = gl.canvas as HTMLCanvasElement;
    gl.uniform2f(uniformLocations.uTextureSize, canvas.width, canvas.height);
  }

  /**
   * 判断过滤器是否处于中性状态（无需应用）
   */
  isNeutralState(): boolean {
    return Math.abs(this.textureStrength) < 0.0001;
  }

}

// 注册过滤器到Fabric.js类注册表
classRegistry.setClass(Texture);

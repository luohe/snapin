import { SHADER_UTILS } from './utils'

// WebGL 着色器代码：清晰度过滤器实现（基于导向滤波算法）
export const fragmentSource = `
  precision highp float;
  uniform sampler2D uTexture;      // 输入纹理（原始图像）
  uniform float uClarity;          // 清晰度参数（0-1）
  uniform float uRadius;           // 导向滤波窗口半径
  uniform float uEpsilon;          // 导向滤波正则化参数
  uniform float uSceneType;        // 场景类型（0:人像, 1:风景, 2:文字, 3:自动）
  uniform vec2 uTextureSize;       // 纹理尺寸（宽度，高度）
  varying vec2 vTexCoord;          // 纹理坐标（插值后）
  
  ${SHADER_UTILS}
  
  // 获取像素大小
  vec2 getTexelSize() {
    // 使用传入的纹理尺寸计算像素大小
    return vec2(1.0 / uTextureSize.x, 1.0 / uTextureSize.y);
  }
  
  // 计算局部均值和方差（简化版导向滤波的局部统计量）
  void calculateLocalStatistics(sampler2D texture, vec2 texCoord, float radius, out float mean, out float variance) {
    vec2 texelSize = getTexelSize();
    
    // 窗口半径（像素数）
    int windowRadius = int(radius);
    
    // 限制窗口半径在合理范围内
    windowRadius = windowRadius > 4 ? 4 : windowRadius; // WebGL 1.0 限制循环次数
    
    // 累加器
    float sum = 0.0;
    float sqSum = 0.0;
    int count = 0;
    
    // 在窗口内采样
    for (int y = -4; y <= 4; y++) {
      if (y > windowRadius || y < -windowRadius) continue;
      
      for (int x = -4; x <= 4; x++) {
        if (x > windowRadius || x < -windowRadius) continue;
        
        // 计算采样坐标
        vec2 offset = vec2(float(x) * texelSize.x, float(y) * texelSize.y);
        
        // 确保采样坐标在纹理范围内
        vec2 sampleCoord = texCoord + offset;
        sampleCoord = clamp(sampleCoord, vec2(0.0), vec2(1.0));
        
        vec4 color = texture2D(texture, sampleCoord);
        
        // 计算灰度值
        float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
        
        // 累加
        sum += gray;
        sqSum += gray * gray;
        count++;
      }
    }
    
    // 计算均值和方差
    mean = sum / float(count);
    float varCalc = sqSum / float(count) - mean * mean;
    variance = varCalc < 0.0 ? 0.0 : varCalc;
  }
  
  // 应用S曲线对比度增强
  float applySCurve(float value, float strength) {
    float center = 0.5;
    float delta = value - center;
    float sign = delta >= 0.0 ? 1.0 : -1.0;
    // 使用适中的指数，在保持低颗粒感的同时提供更明显的对比度
    float adjustedDelta = sign * pow(abs(delta), 0.8 + strength * 0.4);
    return clamp(center + adjustedDelta, 0.0, 1.0);
  }
  
  // 计算细节增强因子
  float calculateDetailFactor(float a, float strength) {
    // 基础增强因子（提高系数，增强清晰度效果）
    float factor = 1.0 + strength * 3.5;
    
    // 根据a系数调整增强因子
    // a接近1（边缘区域）：强化增强
    // a接近0（平滑区域）：减弱增强
    float edgeWeight = pow(a, 0.55); // 非线性映射，略微降低指数使边缘更清晰
    
    // 最终增强因子
    return factor * (0.3 + edgeWeight * 0.7);
  }
  
  // 根据场景类型调整参数
  void adjustParamsBySceneType(inout float radius, inout float epsilon, float clarity, float sceneType) {
    // 根据场景类型调整epsilon和radius参数
    if (sceneType == 0.0) { // 人像
      // 人像模式：提高epsilon以减少颗粒感，增大radius使平滑更均匀
      epsilon = epsilon * 1.5 < 0.001 ? 0.001 : epsilon * 1.5;
      radius = radius < 4.0 ? 4.0 : radius;
    } else if (sceneType == 1.0) { // 风景
      // 风景模式：提高epsilon以强化纹理层次，较大的radius
      epsilon = epsilon * 1.2 > 0.1 ? 0.1 : epsilon * 1.2;
      radius = radius < 5.0 ? 5.0 : radius;
    } else if (sceneType == 2.0) { // 文字
      // 文字模式：低epsilon和小radius以保留锐利边缘
      epsilon = epsilon * 0.5 < 0.001 ? 0.001 : epsilon * 0.5;
      radius = radius > 3.0 ? 3.0 : radius;
    } else { // 自动
      // 自动模式：根据clarity强度动态调整
      // clarity越高，radius略减小以保留更多细节
      if (clarity > 0.7) {
        radius = radius * 0.8 < 2.0 ? 2.0 : radius * 0.8;
      } else if (clarity < 0.3) {
        radius = radius * 1.2 > 8.0 ? 8.0 : radius * 1.2;
      }
    }
    
    // 根据clarity强度调整epsilon
    // clarity越高，epsilon越小，保留更多细节
    epsilon = epsilon * (1.0 - clarity * 0.3);
  }
  
  void main() {
    // 1. 读取原始像素颜色
    vec4 color = texture2D(uTexture, vTexCoord);
    
    // 如果清晰度为0，直接输出原始颜色
    if (uClarity == 0.0) {
      gl_FragColor = color;
      return;
    }
    
    // 2. 调整参数（根据场景类型）
    float radius = uRadius;
    float epsilon = uEpsilon;
    adjustParamsBySceneType(radius, epsilon, uClarity, uSceneType);
    
    // 3. 计算局部统计量（均值和方差）
    float mean, variance;
    calculateLocalStatistics(uTexture, vTexCoord, radius, mean, variance);
    
    // 4. 计算导向滤波的系数a和b
    // 对于每个窗口：q = a * I + b，其中I是导向图像，q是输出图像
    // 确保方差不为负值，避免数值不稳定
    variance = variance < 0.0 ? 0.0 : variance;
    float a = variance / (variance + epsilon);
    // 限制a的范围，避免极端值
    a = clamp(a, 0.0, 0.95);
    float b = (1.0 - a) * mean;
    
    // 5. 计算边缘强度（a系数越大，越可能是边缘）
    float edgeStrength = a * 3.0 > 1.0 ? 1.0 : a * 3.0; // 缩放到0-1范围
    
    // 6. 计算细节增强因子
    float detailFactor = calculateDetailFactor(a, uClarity);
    
    // 7. 计算原始图像与导向滤波结果的差异（细节层）
    float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
    float filteredGray = a * gray + b;
    float detail = gray - filteredGray;
    
    // 8. 增强细节层，但限制增强幅度以避免过度增强
    float enhancedDetail = detail * detailFactor;
    
    // 对人像场景应用适当的限制，但允许更多细节
    float detailLimit = uSceneType == 0.0 ? 0.12 : 0.18;
    
    // 应用非线性压缩，使大的细节变化更平滑
    float sign = enhancedDetail >= 0.0 ? 1.0 : -1.0;
    enhancedDetail = sign * pow(abs(enhancedDetail), 1.1);
    
    // 限制增强的幅度，避免过度增强导致伪影
    enhancedDetail = clamp(enhancedDetail, -detailLimit, detailLimit);
    
    // 9. 将增强后的细节添加回原始图像
    // 转换到HSL空间进行处理
    vec3 hsl = rgbToHsl(color.rgb);
    
    // 10. 仅调整明度通道，保持色相和饱和度不变
    float newL = hsl.z + enhancedDetail * uClarity;
    
    // 11. 对边缘区域应用适当的对比度增强
    // 人像模式下使用适中的边缘增强强度
    float edgeEnhanceThreshold = uSceneType == 0.0 ? 0.4 : 0.25;
    float edgeEnhanceStrength = uSceneType == 0.0 ? 0.15 : 0.25;
    
    if (edgeStrength > edgeEnhanceThreshold) {
      newL = applySCurve(newL, uClarity * edgeEnhanceStrength * edgeStrength);
    }
    
    // 12. 确保明度在有效范围内
    newL = clamp(newL, 0.0, 1.0);
    hsl.z = newL;
    
    // 13. 转回RGB空间
    vec3 rgb = hslToRgb(hsl);
    
    // 14. 输出最终颜色（保持Alpha不变）
    gl_FragColor = vec4(rgb, color.a);
  }
`;
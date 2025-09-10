import { SHADER_UTILS } from './utils'

// WebGL 着色器代码：纹理滤镜实现（轻量化USM + 快速导向滤波）
export const fragmentSource = `
  precision highp float;
  uniform sampler2D uTexture;      // 输入纹理（原始图像）
  uniform float uTextureIntensity; // 纹理增强强度（0-1）
  uniform float uRadius;          // 导向滤波窗口半径
  uniform float uEpsilon;         // 导向滤波正则化参数
  uniform float uUSMAmount;       // USM增强系数
  uniform float uBoxBlurRadius;   // 盒滤波半径
  uniform vec2 uTextureSize;      // 纹理尺寸（宽度，高度）
  uniform float uNoiseSuppressionLevel; // 噪声抑制水平（0-1）
  varying vec2 vTexCoord;         // 纹理坐标（插值后）
  
  ${SHADER_UTILS}
  
  // 获取像素大小
  vec2 getTexelSize() {
    return vec2(1.0 / uTextureSize.x, 1.0 / uTextureSize.y);
  }
  
  // 加权盒滤波实现（近似高斯滤波，提高边缘处理质量）
  vec4 boxBlur(sampler2D texture, vec2 texCoord, float radius) {
    vec2 texelSize = getTexelSize();
    int r = int(radius);
    
    // 限制半径大小，避免循环过多
    r = r > 3 ? 3 : r;
    
    vec4 sum = vec4(0.0);
    float totalWeight = 0.0;
    vec4 centerColor = texture2D(texture, texCoord);
    
    // 预先计算半径的平方，用于距离权重计算
    float radiusSq = float(r * r);
    
    // 中心像素额外增强（模拟高斯核的中心峰值）
    float centerWeight = 2.0; // 增加中心权重
    sum += centerColor * centerWeight;
    totalWeight += centerWeight;
    
    // 加权盒滤波：使用距离衰减权重，近似高斯效果
    for (int y = -3; y <= 3; y++) {
      if (y > r || y < -r) continue;
      
      for (int x = -3; x <= 3; x++) {
        if (x > r || x < -r) continue;
        if (x == 0 && y == 0) continue; // 跳过中心像素（已经加过权重）
        
        // 计算距离的平方
        float distSq = float(x*x + y*y);
        
        // 计算基于距离的权重（更接近高斯权重）
        // 使用二次函数近似高斯衰减
        float weight = 1.0 - (distSq / radiusSq);
        weight = weight * weight; // 平方使衰减更接近高斯
        
        vec2 offset = vec2(float(x), float(y)) * texelSize;
        vec4 sampleColor = texture2D(texture, texCoord + offset);
        
        sum += sampleColor * weight;
        totalWeight += weight;
      }
    }
    
    // 防止除以零
    return sum / max(totalWeight, 0.001);
  }
  
  // 计算局部统计量（用于导向滤波）- 多通道版本
  void calculateLocalStatistics(sampler2D texture, vec2 texCoord, float radius, 
                               out float mean, out float variance, 
                               out vec3 rgbMean, out float noiseLevel) {
    vec2 texelSize = getTexelSize();
    int windowRadius = int(radius);
    
    // 限制窗口半径在合理范围内
    windowRadius = windowRadius > 4 ? 4 : windowRadius;
    
    float sum = 0.0;
    float sqSum = 0.0;
    vec3 rgbSum = vec3(0.0);
    float maxDiff = 0.0; // 用于估计噪声水平
    float sumGradient = 0.0; // 累计梯度用于更精确的噪声估计
    float prevGray = 0.0;
    int count = 0;
    
    // 预先计算半径的平方，用于加权
    float radiusSq = float(windowRadius * windowRadius);
    
    // 在窗口内采样
    for (int y = -4; y <= 4; y++) {
      if (y > windowRadius || y < -windowRadius) continue;
      
      for (int x = -4; x <= 4; x++) {
        if (x > windowRadius || x < -windowRadius) continue;
        
        // 计算当前像素到中心的距离平方
        float distSq = float(x*x + y*y);
        
        // 计算距离权重（越近权重越大）
        float weight = 1.0 - sqrt(distSq) / float(windowRadius);
        
        // 优化循环：合并条件判断
        vec2 offset = vec2(float(x), float(y)) * texelSize;
        vec4 color = texture2D(texture, texCoord + offset);
        
        // 转换为亮度
        float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
        
        // 累加RGB通道值（用于多通道处理）
        rgbSum += color.rgb * weight;
        
        // 估计噪声水平（相邻像素差异的最大值和平均梯度）
        if (count > 0) {
          float diff = abs(gray - prevGray);
          maxDiff = max(maxDiff, diff);
          sumGradient += diff;
        }
        prevGray = gray;
        
        sum += gray * weight;
        sqSum += gray * gray * weight;
        count += 1;
      }
    }
    
    // 计算均值和方差
    float invCount = 1.0 / float(count);
    mean = sum * invCount;
    variance = (sqSum * invCount) - (mean * mean);
    
    // 确保方差非负
    variance = max(variance, 0.0);
    
    // 计算RGB均值（用于多通道处理）
    rgbMean = rgbSum * invCount;
    
    // 估计噪声水平（0-1范围）
    // 结合最大差异和平均梯度进行更精确的噪声估计
    float avgGradient = sumGradient * invCount;
    float gradientRatio = clamp(avgGradient / max(maxDiff, 0.001), 0.0, 1.0);
    
    // 调整噪声水平估计：考虑方差（低方差区域的梯度更可能是噪声）
    noiseLevel = mix(clamp(maxDiff / 0.2, 0.0, 1.0), 
                    gradientRatio, 
                    0.5);
    
    // 在低方差区域增加噪声估计
    noiseLevel = mix(noiseLevel, noiseLevel * (1.0 + (1.0 - sqrt(variance) * 5.0)), 0.3);
    noiseLevel = clamp(noiseLevel, 0.0, 1.0);
  }
  
  void main() {
    // 1. 读取原始像素颜色
    vec4 color = texture2D(uTexture, vTexCoord);
    
    // 如果纹理增强强度为0，直接返回原始颜色
    if (uTextureIntensity <= 0.001) {
      gl_FragColor = color;
      return;
    }
    
    // 2. 转换为亮度通道（Y通道）
    float luminance = dot(color.rgb, vec3(0.299, 0.587, 0.114));
    
    // 3. 轻量化USM实现
    // 3.1 对亮度通道进行加权盒滤波（近似高斯效果）
    vec4 blurColor = boxBlur(uTexture, vTexCoord, uBoxBlurRadius);
    float blurLuminance = dot(blurColor.rgb, vec3(0.299, 0.587, 0.114));
    
    // 3.2 计算细节图（原图 - 模糊图）
    float detail = luminance - blurLuminance;
    
    // 4. 快速导向滤波实现（多通道版本）
    // 4.1 计算局部统计量（包括RGB均值和噪声水平）
    float mean, variance;
    vec3 rgbMean;
    float noiseLevel;
    calculateLocalStatistics(uTexture, vTexCoord, uRadius, mean, variance, rgbMean, noiseLevel);
    
    // 4.2 根据噪声水平自适应调整USM增强系数
    // 噪声越高，增强系数越低，避免放大噪点
    // 使用用户设置的噪声抑制水平来控制抑制强度
    float adaptiveUSMAmount = uUSMAmount * (1.0 - noiseLevel * uNoiseSuppressionLevel);
    
    // 4.3 增强细节并叠加回原图（自适应增强）
    float enhancedLuminance = luminance + detail * adaptiveUSMAmount * uTextureIntensity;
    
    // 4.4 计算导向滤波系数（调整系数以增强效果）
    // 根据局部方差自适应调整epsilon参数（平坦区域使用更大的epsilon）
    float adaptiveEpsilon = mix(uEpsilon * 0.8, uEpsilon * 2.0, 
                              step(variance, 0.005)); // 平坦区域判断阈值
    
    float a = variance / (variance + adaptiveEpsilon);
    float b = mean - a * mean;
    
    // 4.5 应用导向滤波（保边平滑）
    float filteredLuminance = a * enhancedLuminance + b;
    
    // 4.6 增强纹理对比度（根据局部方差自适应调整增强强度）
    // 使用用户设置的噪声抑制水平来控制对比度增强
    float contrastEnhance = mix(0.3, 0.1, noiseLevel * uNoiseSuppressionLevel); // 噪声高时减少对比度增强
    filteredLuminance = filteredLuminance + (filteredLuminance - mean) * contrastEnhance;
    
    // 5. 多通道处理：保留更多色彩细节
    // 5.1 计算RGB通道的偏差
    vec3 colorDeviation = color.rgb - rgbMean;
    
    // 5.2 计算最终亮度值（原始亮度和过滤后亮度的加权平均）
    float finalLuminance = mix(luminance, 
                             enhancedLuminance * 0.6 + filteredLuminance * 0.4, 
                             uTextureIntensity);
    
    // 6. 计算亮度比例，保持颜色平衡（增加数值稳定性）
    float luminanceRatio = (luminance > 0.01) ? 
                          finalLuminance / luminance : 
                          finalLuminance / max(luminance, 0.01);
    
    // 限制亮度比例范围，避免极端值
    luminanceRatio = clamp(luminanceRatio, 0.5, 2.0);
    
    // 7. 应用亮度比例到RGB通道，同时保留色彩偏差
    // 根据噪声水平和抑制强度调整色彩偏差保留量
    float colorDeviationFactor = mix(1.0, 0.8, uTextureIntensity * mix(0.8, 1.0, 1.0 - noiseLevel * uNoiseSuppressionLevel));
    vec3 finalColor = rgbMean * luminanceRatio + colorDeviation * colorDeviationFactor;
    
    // 8. 确保像素值在有效范围内
    finalColor = clamp(finalColor, 0.0, 1.0);
    
    // 9. 输出最终颜色（保持Alpha不变）
    gl_FragColor = vec4(finalColor, color.a);
  }
`;
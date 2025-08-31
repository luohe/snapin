
// WebGL 着色器代码
export const fragmentSource = `
  precision highp float;
  uniform sampler2D uTexture;           // 输入纹理（原始图像）
  uniform float uShadowIntensity;       // 阴影调节强度（-1到1）
  uniform float uShadowMinThreshold;    // 阴影最小阈值（0-1，默认0.1）
  uniform float uShadowMaxThreshold;    // 阴影最大阈值（0-1，默认0.4）
  varying vec2 vTexCoord;               // 纹理坐标（插值后）

  void main() {
    // 1. 读取原始像素颜色
    vec4 color = texture2D(uTexture, vTexCoord);
    
    // 2. 计算像素亮度（基于人眼感知的加权平均）
    float brightness = 0.299 * color.r + 0.587 * color.g + 0.114 * color.b;
    
    // 3. 判断是否为需要调整的阴影区域（亮度在最小和最大阈值之间）
    if (brightness > uShadowMinThreshold && brightness < uShadowMaxThreshold) {
      // 4. 计算阴影区域的影响因子（中间区域影响最大）
      float normalizedBrightness = (brightness - uShadowMinThreshold) / 
                                  (uShadowMaxThreshold - uShadowMinThreshold);
      float shadowInfluence = 1.0 - abs(normalizedBrightness - 0.5) * 2.0;
      
      // 5. 计算阴影调整系数（非线性响应）
      float shadowFactor;
      if (uShadowIntensity >= 0.0) {
        // 提亮阴影：使用指数曲线，避免过度提亮
        shadowFactor = 1.0 + uShadowIntensity * shadowInfluence * 2.0;
      } else {
        // 压暗阴影：使用更平缓的曲线，避免过度压暗
        shadowFactor = 1.0 + uShadowIntensity * shadowInfluence * 0.5;
      }
      
      // 6. 应用阴影调整，保持颜色比例
      float total = color.r + color.g + color.b;
      if (total > 0.0) {
        vec3 ratios = color.rgb / total;
        vec3 adjusted = ratios * (total * shadowFactor);
        color.rgb = clamp(adjusted, 0.0, 1.0);
      }
    }
    
    // 7. 输出最终颜色
    gl_FragColor = color;
  }
`;
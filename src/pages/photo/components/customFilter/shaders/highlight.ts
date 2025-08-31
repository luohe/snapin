export 
// WebGL 着色器代码
const fragmentSource = `
  precision highp float;
  uniform sampler2D uTexture;             // 输入纹理（原始图像）
  uniform float uHighlightIntensity;      // 高光调节强度（-1到1）
  uniform float uHighlightMinThreshold;   // 高光最小阈值（0-1，默认0.6）
  uniform float uHighlightMaxThreshold;   // 高光最大阈值（0-1，默认0.9）
  varying vec2 vTexCoord;                 // 纹理坐标（插值后）

  void main() {
    // 1. 读取原始像素颜色
    vec4 color = texture2D(uTexture, vTexCoord);
    
    // 2. 计算像素亮度（基于人眼感知的加权平均）
    float brightness = 0.299 * color.r + 0.587 * color.g + 0.114 * color.b;
    
    // 3. 判断是否为需要调整的高光区域（亮度在最小和最大阈值之间）
    if (brightness > uHighlightMinThreshold && brightness < uHighlightMaxThreshold) {
      // 4. 计算高光区域的影响因子（中间区域影响最大）
      float normalizedBrightness = (brightness - uHighlightMinThreshold) / 
                                  (uHighlightMaxThreshold - uHighlightMinThreshold);
      float highlightInfluence = 1.0 - abs(normalizedBrightness - 0.5) * 2.0;
      
      // 5. 计算高光调整系数（非线性响应）
      float highlightFactor;
      if (uHighlightIntensity >= 0.0) {
        // 提亮高光：使用更平缓的曲线，避免过度提亮
        highlightFactor = 1.0 + uHighlightIntensity * highlightInfluence * 0.5;
      } else {
        // 压暗高光：使用更明显的曲线，有效恢复细节
        highlightFactor = 1.0 + uHighlightIntensity * highlightInfluence * 2.0;
      }
      
      // 6. 应用高光调整，保持颜色比例
      float total = color.r + color.g + color.b;
      if (total > 0.0) {
        vec3 ratios = color.rgb / total;
        vec3 adjusted = ratios * (total * highlightFactor);
        color.rgb = clamp(adjusted, 0.0, 1.0);
      }
    }
    
    // 7. 输出最终颜色
    gl_FragColor = color;
  }
`;
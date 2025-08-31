import { SHADER_UTILS } from './utils'

// WebGL 着色器代码：鲜明度过滤器实现
export const fragmentSource = `
  precision highp float;
  uniform sampler2D uTexture;      // 输入纹理（原始图像）
  uniform float uVividness;        // 鲜明度参数（0-1）
  uniform float uGaussianRadius;   // 高斯模糊半径（用于Unsharp Mask）
  varying vec2 vTexCoord;          // 纹理坐标（插值后）
  
  ${SHADER_UTILS}
  
  // 高斯函数：计算高斯权重
  float gaussian(float x, float radius) {
    float safeRadius = max(radius, 0.001);
    return exp(-0.5 * (x * x) / (safeRadius * safeRadius)) / (sqrt(2.0 * 3.14159) * safeRadius);
  }
  
  // 应用S曲线对比度增强
  float applySCurve(float value, float strength) {
    float center = 0.5;
    float delta = value - center;
    float sign = delta >= 0.0 ? 1.0 : -1.0;
    float adjustedDelta = sign * pow(abs(delta), 0.75 + strength * 0.5);
    return clamp(center + adjustedDelta, 0.0, 1.0);
  }
  
  // 检测是否为肤色
  bool isSkinTone(float h, float s, float l) {
    // 将h从0-1范围转换为0-360度
    float hue = h * 360.0;
    
    // 肤色的色相范围（约0-50度和340-360度）
    bool isHueInRange = (hue >= 0.0 && hue <= 50.0) || (hue >= 340.0 && hue <= 360.0);
    
    // 肤色的饱和度和明度范围
    bool isSatInRange = s >= 0.1 && s <= 0.6;
    bool isLightInRange = l >= 0.2 && l <= 0.9;
    
    return isHueInRange && isSatInRange && isLightInRange;
  }
  
  // 采样周围像素并应用高斯模糊
  vec4 sampleBlur(sampler2D texture, vec2 texCoord, float radius) {
    // 获取纹理尺寸（WebGL 1.0兼容方式）
    vec2 texSize = vec2(1.0/vTexCoord.x, 1.0/vTexCoord.y) * 0.1;
    float texelSizeX = 1.0 / texSize.x;
    float texelSizeY = 1.0 / texSize.y;
    
    // 高斯核半径（像素数）
    int kernelRadius = int(radius * 3.0);
    
    // 累加器
    vec4 color = vec4(0.0);
    float weightSum = 0.0;
    
    // 水平方向模糊
    for (int i = -8; i <= 8; i++) {
      if (i > kernelRadius || i < -kernelRadius) continue;
      
      float weight = gaussian(float(i), radius);
      vec2 offset = vec2(float(i) * texelSizeX, 0.0);
      color += texture2D(texture, texCoord + offset) * weight;
      weightSum += weight;
    }
    
    return color / weightSum;
  }
  
  void main() {
    // 1. 读取原始像素颜色
    vec4 color = texture2D(uTexture, vTexCoord);
    
    // 如果鲜明度为0，直接输出原始颜色
    if (uVividness == 0.0) {
      gl_FragColor = color;
      return;
    }
    
    // 2. RGB转HSL
    vec3 hsl = rgbToHsl(color.rgb);
    
    // 3. 检测是否为肤色区域
    bool isSkin = isSkinTone(hsl.x, hsl.y, hsl.z);
    
    // 4. 非线性亮度对比度增强（S曲线）
    if (!isSkin || uVividness < 0.5) {
      // S曲线对比度增强（保持中间调，增强暗部和亮部）
      hsl.z = applySCurve(hsl.z, uVividness * 0.5);
    }
    
    // 5. 智能饱和度提升（类似Vibrance，保护已饱和区域）
    if (!isSkin || uVividness < 0.3) {
      // 饱和度提升系数（低饱和区域提升更多）
      float satBoost = (1.0 - hsl.y) * uVividness * 0.7;
      hsl.y = min(1.0, hsl.y + satBoost);
    }
    
    // 6. HSL转回RGB
    vec3 rgb = hslToRgb(hsl);
    
    // 7. 应用Unsharp Mask锐化效果
    // 获取模糊版本的图像
    vec4 blurColor = sampleBlur(uTexture, vTexCoord, uGaussianRadius);
    
    // 应用Unsharp Mask公式：原图 + (原图 - 模糊图) * 锐化强度
    float sharpIntensity = uVividness * 0.5;
    rgb = rgb + (rgb - blurColor.rgb) * sharpIntensity;
    
    // 8. 限制在0-1范围内
    rgb = clamp(rgb, 0.0, 1.0);
    
    // 9. 输出最终颜色（保持Alpha不变）
    gl_FragColor = vec4(rgb, color.a);
  }
`;
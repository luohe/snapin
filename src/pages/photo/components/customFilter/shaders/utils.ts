/**
 * WebGL着色器工具函数模板（避免代码重复）
 */
export const SHADER_UTILS = `
  // 色相转RGB分量（与JS端hue2rgb逻辑完全对齐）
  float hue2rgb(float p, float q, float t) {
    if (t < 0.0) t += 1.0;
    if (t > 1.0) t -= 1.0;
    if (t < 1.0/6.0) return p + (q - p) * 6.0 * t;
    if (t < 1.0/2.0) return q;
    if (t < 2.0/3.0) return p + (q - p) * (2.0/3.0 - t) * 6.0;
    return p;
  }

  // RGB转HSL（与JS端rgbToHsl逻辑完全对齐）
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

  // HSL转RGB（与JS端hslToRgb逻辑完全对齐）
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


/**
 * 通用工具函数：RGB转HSL（输入输出均为0-1范围）
 * @param r - 红色通道值（0-1）
 * @param g - 绿色通道值（0-1）
 * @param b - 蓝色通道值（0-1）
 * @returns [h, s, l] - 色相（0-1）、饱和度（0-1）、明度（0-1）
 */
export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const maxVal = Math.max(r, g, b);
  const minVal = Math.min(r, g, b);
  let h = 0, s = 0, l = (maxVal + minVal) / 2;

  if (maxVal !== minVal) {
    const d = maxVal - minVal;
    // 根据明度动态计算饱和度分母，保证视觉一致性
    s = l > 0.5 ? d / (2 - maxVal - minVal) : d / (maxVal + minVal);

    // 计算色相（映射到0-1范围，对应色轮0-360°）
    if (maxVal === r) {
      h = (g - b) / d + (g < b ? 6 : 0);
    } else if (maxVal === g) {
      h = (b - r) / d + 2;
    } else {
      h = (r - g) / d + 4;
    }
    h /= 6;
  }

  return [h, s, l];
}

/**
 * 通用工具函数：色相转RGB分量（辅助HSL转RGB）
 * @param p - 中间参数（由明度和饱和度计算）
 * @param q - 中间参数（由明度和饱和度计算）
 * @param t - 色相偏移量（0-1）
 * @returns 对应RGB分量值（0-1）
 */
export function hue2rgb(p: number, q: number, t: number): number {
  let adjustedT = t;
  // 处理色相循环（t<0或t>1时）
  if (adjustedT < 0) adjustedT += 1;
  if (adjustedT > 1) adjustedT -= 1;

  // 色相到RGB分量的分段映射
  if (adjustedT < 1 / 6) return p + (q - p) * 6 * adjustedT;
  if (adjustedT < 1 / 2) return q;
  if (adjustedT < 2 / 3) return p + (q - p) * (2 / 3 - adjustedT) * 6;
  return p;
}

/**
 * 通用工具函数：HSL转RGB（输入输出均为0-1范围）
 * @param h - 色相（0-1）
 * @param s - 饱和度（0-1）
 * @param l - 明度（0-1）
 * @returns [r, g, b] - 红、绿、蓝通道值（0-1）
 */
export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  // 饱和度为0时，直接返回灰度值
  if (s === 0) {
    return [l, l, l];
  }

  // 计算中间参数p和q（控制RGB分量的范围）
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;

  // 分别计算RGB三个通道值
  return [
    hue2rgb(p, q, h + 1 / 3),  // 红色通道（色相偏移+120°）
    hue2rgb(p, q, h),          // 绿色通道（原始色相）
    hue2rgb(p, q, h - 1 / 3)   // 蓝色通道（色相偏移-120°）
  ];
}

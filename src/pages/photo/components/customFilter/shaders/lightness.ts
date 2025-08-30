import { SHADER_UTILS } from './utils'

export const fragmentSource = `
      precision highp float;
      uniform sampler2D uTexture;    // 输入纹理（原始图像）
      uniform float uLightness;      // 明度调节量（-1到1）
      varying vec2 vTexCoord;        // 纹理坐标（插值后）

      ${SHADER_UTILS}

      void main() {
        // 1. 读取原始像素颜色
        vec4 color = texture2D(uTexture, vTexCoord);
        // 2. RGB转HSL，分离明度分量
        vec3 hsl = rgbToHsl(color.rgb);
        // 3. 调节明度（限制在0-1范围，避免溢出）
        hsl.z = clamp(hsl.z + uLightness, 0.0, 1.0);
        // 4. HSL转RGB，保持色相和饱和度不变
        color.rgb = hslToRgb(hsl);
        // 5. 输出最终颜色（透明度不变）
        gl_FragColor = color;
      }
    `;
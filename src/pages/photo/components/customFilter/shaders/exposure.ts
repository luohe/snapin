export const fragmentSource = `
      precision highp float;
      uniform sampler2D uTexture;    // 输入纹理（原始图像）
      uniform float uExposure;       // 曝光调节量（-1到1）
      varying vec2 vTexCoord;        // 纹理坐标（插值后）

      void main() {
        // 1. 读取原始像素颜色
        vec4 color = texture2D(uTexture, vTexCoord);
        
        // 2. 计算曝光系数（使用指数函数模拟曝光效果）
        float exposureFactor = exp2(uExposure);
        
        // 3. 对RGB通道应用曝光调节（保持Alpha不变）
        color.rgb *= exposureFactor;
        
        // 4. 限制在[0,1]范围内避免溢出
        color.rgb = clamp(color.rgb, 0.0, 1.0);
        
        // 5. 输出最终颜色
        gl_FragColor = color;
      }
    `;
// WebGL 着色器代码：核心修复 textureSize 使用错误，适配 WebGL 1.0
export const fragmentSource = `
precision highp float;
uniform sampler2D uTexture;
uniform float uVividness;
uniform float uGaussianRadius;
uniform vec2 uTextureSize; // 新增：从JS传递纹理尺寸（替代textureSize函数）
varying vec2 vTexCoord;

// 高斯核权重计算函数
float gaussian(float x, float radius) {
    float safeRadius = max(radius, 0.001); // 避免除以零
    return exp(-0.5 * (x * x) / (safeRadius * safeRadius)) / (sqrt(2.0 * 3.14159) * safeRadius);
}

void main() {
    // 1. 读取原始像素颜色
    vec4 originalColor = texture2D(uTexture, vTexCoord);
    
    // 2. 计算像素亮度（基于人眼感知的加权平均）
    float brightness = 0.299 * originalColor.r + 0.587 * originalColor.g + 0.114 * originalColor.b;
    
    // 3. 亮度对比度增强（非线性提升）
    float exponent = 1.0 + uVividness * 0.5;
    float newBrightness = pow(brightness, exponent);
    newBrightness = clamp(newBrightness, 0.0, 1.0);
    
    // 4. 饱和度适度提高（类似Vibrance方式）
    float gray = 0.299 * originalColor.r + 0.587 * originalColor.g + 0.114 * originalColor.b;
    vec3 newColor = mix(vec3(gray), originalColor.rgb, newBrightness * uVividness);
    newColor = clamp(newColor, 0.0, 1.0);
    
    // 5. 微量Unsharp Mask（边缘锐化）- 核心修复：用uTextureSize计算texelSize
    // 修复：vec2（2维向量）除以vec2，维度匹配；用uTextureSize（从JS传递的纹理宽高）
    vec2 texelSize = 1.0 / uTextureSize; 
    float weightSum = 0.0;
    vec3 blurredColor = vec3(0.0);
    
    // 3x3邻域高斯采样
    for (int x = -1; x <= 1; ++x) {
        for (int y = -1; y <= 1; ++y) {
            // 修复：offset计算用vec2（整数转浮点数），与texelSize（vec2）相乘
            vec2 offset = vec2(float(x), float(y)) * texelSize;
            vec4 neighborColor = texture2D(uTexture, vTexCoord + offset);
            float distance = sqrt(float(x*x + y*y));
            float weight = gaussian(distance, uGaussianRadius);
            
            weightSum += weight;
            blurredColor += neighborColor.rgb * weight;
        }
    }
    
    // 避免除以零
    weightSum = max(weightSum, 0.001);
    blurredColor /= weightSum;
    
    // 锐化计算并钳位颜色值
    vec3 unsharpColor = originalColor.rgb + (originalColor.rgb - blurredColor) * uVividness * 0.1;
    unsharpColor = clamp(unsharpColor, 0.0, 1.0);
    
    // 6. 输出最终颜色
    gl_FragColor = vec4(unsharpColor, originalColor.a);
}
`;
import { filters, classRegistry } from 'fabric';
import type {
    T2DPipelineState,
    TWebGLUniformLocationMap
} from 'fabric';
import { fragmentSource } from './shaders/vividness';
import { rgbToHsl, hslToRgb } from './utils';

export interface VividnessFilterProps {
    vividness?: number;
    gaussianRadius?: number;
}

const vividnessDefaultValues: Required<VividnessFilterProps> = {
    vividness: 0,
    gaussianRadius: 1
};

/**
 * 高斯函数：用于Unsharp Mask锐化算法中的权重计算
 * @param x - 距离中心点的距离
 * @param radius - 高斯半径，控制模糊范围
 * @returns 高斯权重值
 */
const gaussian = (x: number, radius: number): number => {
    const safeRadius = Math.max(radius, 0.001);
    return Math.exp(-0.5 * (x * x) / (safeRadius * safeRadius)) / (Math.sqrt(2.0 * Math.PI) * safeRadius);
};

/**
 * 鲜明度过滤器：结合对比度增强、智能饱和度提升和Unsharp Mask锐化
 * 核心特性：
 * 1. 非线性亮度对比度增强 - 保持中间调，增强暗部和亮部对比
 * 2. 智能饱和度提升 - 类似Vibrance，保护已饱和区域和肤色
 * 3. 微量Unsharp Mask - 增强边缘细节，提高图像清晰度
 */
export class Vividness extends filters.BaseFilter<"Vividness", VividnessFilterProps> {
    /** 鲜明度参数（0-1） */
    public vividness: number;
    
    /** 高斯模糊半径（0.5-2），用于Unsharp Mask */
    public gaussianRadius: number;

    /** 过滤器类型标识 */
    static type = 'Vividness';
    
    /** 过滤器默认参数 */
    static defaults = vividnessDefaultValues;
    
    /** WebGL着色器uniform变量列表 */
    static uniformLocations = ['uVividness', 'uGaussianRadius'];

    /**
     * 构造函数
     * @param options - 过滤器参数
     */
    constructor(options: VividnessFilterProps = {}) {
        super();
        this.vividness = Math.max(0, Math.min(1, options.vividness ?? vividnessDefaultValues.vividness));
        this.gaussianRadius = Math.max(0.5, Math.min(2, options.gaussianRadius ?? vividnessDefaultValues.gaussianRadius));
    }

    /**
     * 获取WebGL着色器片段代码
     * @returns GLSL片段着色器代码
     */
    getFragmentSource(): string {
        return fragmentSource;
    }

    /**
     * 2D Canvas 渲染实现
     * 结合三种效果：
     * 1. 非线性亮度对比度增强
     * 2. 智能饱和度提升（保护已饱和区域和肤色）
     * 3. Unsharp Mask锐化（增强边缘细节）
     * @param options - 2D渲染流水线状态（包含图像像素数据）
     */
    applyTo2d({ imageData: { data, width, height } }: T2DPipelineState): void {
        // 如果鲜明度为0，不做任何处理
        if (this.vividness === 0) return;
        
        // 创建原始图像的副本，用于Unsharp Mask
        const origData = new Uint8ClampedArray(data);
        
        // 创建高斯模糊后的图像数据，用于Unsharp Mask
        const blurData = new Uint8ClampedArray(data.length);
        this.applyGaussianBlur(data, blurData, width, height);
        
        // 鲜明度强度系数（0-1）
        const intensity = this.vividness;
        
        // 遍历所有像素（每4个值为一组：R、G、B、A）
        for (let i = 0; i < data.length; i += 4) {
            // 1. 读取原始RGB值（归一化到0-1范围）
            const r = data[i] / 255;
            const g = data[i + 1] / 255;
            const b = data[i + 2] / 255;
            
            // 2. RGB转HSL
            const [h, s, l] = rgbToHsl(r, g, b);
            
            // 3. 检测是否为肤色区域（简化版肤色检测）
            const isSkinTone = this.isSkinTone(h, s, l);
            
            // 4. 非线性亮度对比度增强（S曲线）
            // 保持中间调，增强暗部和亮部对比
            let newL = l;
            if (!isSkinTone || intensity < 0.5) {
                // S曲线对比度增强（保持中间调，增强暗部和亮部）
                newL = this.applySCurve(l, intensity * 0.5);
            }
            
            // 5. 智能饱和度提升（类似Vibrance，保护已饱和区域）
            let newS = s;
            if (!isSkinTone || intensity < 0.3) {
                // 饱和度提升系数（低饱和区域提升更多）
                const satBoost = (1 - s) * intensity * 0.7;
                newS = Math.min(1, s + satBoost);
            }
            
            // 6. HSL转回RGB
            let [newR, newG, newB] = hslToRgb(h, newS, newL);
            
            // 7. 应用Unsharp Mask锐化效果
            // 原理：原图 + (原图 - 模糊图) * 锐化强度
            const sharpIntensity = intensity * 0.5; // 锐化强度系数
            
            // 从模糊图像中读取对应像素
            const blurR = blurData[i] / 255;
            const blurG = blurData[i + 1] / 255;
            const blurB = blurData[i + 2] / 255;
            
            // 应用Unsharp Mask公式
            newR = newR + (newR - blurR) * sharpIntensity;
            newG = newG + (newG - blurG) * sharpIntensity;
            newB = newB + (newB - blurB) * sharpIntensity;
            
            // 8. 限制在0-1范围内
            newR = Math.max(0, Math.min(1, newR));
            newG = Math.max(0, Math.min(1, newG));
            newB = Math.max(0, Math.min(1, newB));
            
            // 9. 更新像素数据（转回0-255范围）
            data[i] = Math.round(newR * 255);
            data[i + 1] = Math.round(newG * 255);
            data[i + 2] = Math.round(newB * 255);
            // Alpha通道保持不变
        }
    }
    
    /**
     * 应用高斯模糊
     * 简化版高斯模糊实现，用于Unsharp Mask
     * @param srcData - 源图像数据
     * @param dstData - 目标图像数据（模糊后）
     * @param width - 图像宽度
     * @param height - 图像高度
     */
    private applyGaussianBlur(
        srcData: Uint8ClampedArray,
        dstData: Uint8ClampedArray,
        width: number,
        height: number
    ): void {
        // 高斯核半径（像素数）
        const radius = Math.round(this.gaussianRadius * 3);
        
        // 复制源数据到目标数据（初始化）
        dstData.set(srcData);
        
        // 水平方向模糊
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let r = 0, g = 0, b = 0;
                let weightSum = 0;
                
                // 应用高斯核
                for (let i = -radius; i <= radius; i++) {
                    const px = Math.min(width - 1, Math.max(0, x + i));
                    const idx = (y * width + px) * 4;
                    
                    // 计算高斯权重
                    const weight = gaussian(i, this.gaussianRadius);
                    
                    // 累加加权像素值
                    r += srcData[idx] * weight;
                    g += srcData[idx + 1] * weight;
                    b += srcData[idx + 2] * weight;
                    weightSum += weight;
                }
                
                // 写入水平模糊结果
                const idx = (y * width + x) * 4;
                dstData[idx] = r / weightSum;
                dstData[idx + 1] = g / weightSum;
                dstData[idx + 2] = b / weightSum;
            }
        }
        
        // 保存水平模糊结果
        const tempData = new Uint8ClampedArray(dstData);
        
        // 垂直方向模糊
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let r = 0, g = 0, b = 0;
                let weightSum = 0;
                
                // 应用高斯核
                for (let j = -radius; j <= radius; j++) {
                    const py = Math.min(height - 1, Math.max(0, y + j));
                    const idx = (py * width + x) * 4;
                    
                    // 计算高斯权重
                    const weight = gaussian(j, this.gaussianRadius);
                    
                    // 累加加权像素值
                    r += tempData[idx] * weight;
                    g += tempData[idx + 1] * weight;
                    b += tempData[idx + 2] * weight;
                    weightSum += weight;
                }
                
                // 写入最终模糊结果
                const idx = (y * width + x) * 4;
                dstData[idx] = r / weightSum;
                dstData[idx + 1] = g / weightSum;
                dstData[idx + 2] = b / weightSum;
                // Alpha通道保持不变
            }
        }
    }
    
    /**
     * 应用S曲线对比度增强
     * 保持中间调，增强暗部和亮部对比
     * @param value - 输入值（0-1）
     * @param strength - 强度系数（0-1）
     * @returns 增强后的值（0-1）
     */
    private applySCurve(value: number, strength: number): number {
        // 中心点固定在0.5
        const center = 0.5;
        // 应用S曲线公式：基于三次函数
        const delta = value - center;
        const sign = Math.sign(delta);
        const adjustedDelta = sign * Math.pow(Math.abs(delta), 0.75 + strength * 0.5);
        return Math.max(0, Math.min(1, center + adjustedDelta));
    }
    
    /**
     * 简化版肤色检测
     * 基于HSL色彩空间的肤色范围检测
     * @param h - 色相（0-1）
     * @param s - 饱和度（0-1）
     * @param l - 明度（0-1）
     * @returns 是否为肤色
     */
    private isSkinTone(h: number, s: number, l: number): boolean {
        // 将h从0-1范围转换为0-360度
        const hue = h * 360;
        
        // 肤色的色相范围（约0-50度和340-360度）
        const isHueInRange = (hue >= 0 && hue <= 50) || (hue >= 340 && hue <= 360);
        
        // 肤色的饱和度和明度范围
        const isSatInRange = s >= 0.1 && s <= 0.6;
        const isLightInRange = l >= 0.2 && l <= 0.9;
        
        return isHueInRange && isSatInRange && isLightInRange;
    }

    /**
     * 判断过滤器是否处于中性状态（无需应用）
     * @returns true：无调节（vividness=0）；false：需应用调节
     */
    isNeutralState(): boolean {
        return this.vividness === 0;
    }

    /**
     * 向WebGL着色器传递uniform变量数据
     * @param gl - WebGL上下文
     * @param uniformLocations - uniform变量位置映射
     */
    sendUniformData(
        gl: WebGLRenderingContext,
        uniformLocations: TWebGLUniformLocationMap
    ): void {
        gl.uniform1f(uniformLocations.uVividness, this.vividness);
        gl.uniform1f(uniformLocations.uGaussianRadius, this.gaussianRadius);
    }
}

classRegistry.setClass(Vividness);

import { filters, classRegistry } from 'fabric';
import type {
    T2DPipelineState,
    TWebGLUniformLocationMap
} from 'fabric';
// 使用相对路径导入clarity着色器，包含.ts扩展名
import { fragmentSource } from './shaders/clarity';
import { rgbToHsl, hslToRgb } from './utils';

export interface ClarityFilterProps {
    clarity?: number;
    radius?: number;
    epsilon?: number;
    sceneType?: 'auto' | 'portrait' | 'landscape' | 'text';
}

const clarityDefaultValues: Required<ClarityFilterProps> = {
    clarity: 0,
    radius: 4,  // 导向滤波窗口半径
    epsilon: 0.04, // 正则化参数
    sceneType: 'auto' // 场景类型
};

/**
 * 计算图像的均值和方差
 * 用于导向滤波算法的局部统计量计算
 * @param data - 图像数据
 * @param width - 图像宽度
 * @param height - 图像高度
 * @param windowRadius - 窗口半径
 * @returns 包含均值和方差的数组
 */
const calculateLocalStatistics = (data: Uint8ClampedArray, width: number, height: number, windowRadius: number): [Float32Array, Float32Array] => {
    // 创建均值和方差数组
    const means = new Float32Array(width * height);
    const variances = new Float32Array(width * height);
    
    // 计算积分图（用于快速计算局部均值）
    const integralImg = new Float32Array(width * height);
    const integralSqImg = new Float32Array(width * height);
    
    // 计算积分图
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const idx = y * width + x;
            const pixelIdx = idx * 4;
            
            // 计算灰度值（亮度）
            const gray = (data[pixelIdx] + data[pixelIdx + 1] + data[pixelIdx + 2]) / (3 * 255);
            
            // 计算当前位置的积分值
            let sum = gray;
            let sqSum = gray * gray;
            
            // 加上左侧像素的积分值（如果存在）
            if (x > 0) {
                sum += integralImg[idx - 1];
                sqSum += integralSqImg[idx - 1];
            }
            
            // 加上上方像素的积分值（如果存在）
            if (y > 0) {
                sum += integralImg[idx - width];
                sqSum += integralSqImg[idx - width];
            }
            
            // 减去重复计算的左上角像素的积分值（如果存在）
            if (x > 0 && y > 0) {
                sum -= integralImg[idx - width - 1];
                sqSum -= integralSqImg[idx - width - 1];
            }
            
            // 保存积分值
            integralImg[idx] = sum;
            integralSqImg[idx] = sqSum;
        }
    }
    
    // 使用积分图计算局部均值和方差
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const idx = y * width + x;
            
            // 确定窗口范围
            const x1 = Math.max(0, x - windowRadius);
            const y1 = Math.max(0, y - windowRadius);
            const x2 = Math.min(width - 1, x + windowRadius);
            const y2 = Math.min(height - 1, y + windowRadius);
            
            // 计算窗口面积
            const area = (x2 - x1 + 1) * (y2 - y1 + 1);
            
            // 使用积分图计算窗口内像素和
            let sum = integralImg[y2 * width + x2];
            let sqSum = integralSqImg[y2 * width + x2];
            
            // 减去窗口外的区域
            if (x1 > 0) {
                sum -= integralImg[y2 * width + (x1 - 1)];
                sqSum -= integralSqImg[y2 * width + (x1 - 1)];
            }
            
            if (y1 > 0) {
                sum -= integralImg[(y1 - 1) * width + x2];
                sqSum -= integralSqImg[(y1 - 1) * width + x2];
            }
            
            if (x1 > 0 && y1 > 0) {
                sum += integralImg[(y1 - 1) * width + (x1 - 1)];
                sqSum += integralSqImg[(y1 - 1) * width + (x1 - 1)];
            }
            
            // 计算均值
            const mean = sum / area;
            
            // 计算方差: E(X²) - E(X)²
            const variance = Math.max(0, sqSum / area - mean * mean);
            
            // 保存结果
            means[idx] = mean;
            variances[idx] = variance;
        }
    }
    
    return [means, variances];
};

/**
 * 清晰度过滤器：使用导向滤波算法实现保边锐化，增强图像细节和边缘
 * 核心特性：
 * 1. 保边锐化 - 使用导向滤波算法，保留边缘的同时增强细节
 * 2. 自适应增强 - 根据图像内容智能调整锐化强度
 * 3. 噪点抑制 - 在平滑区域抑制噪点，避免过度锐化
 * 4. 场景自适应 - 根据不同场景类型（人像、风景、文字）自动调整参数
 */
export class Clarity extends filters.BaseFilter<"Clarity", ClarityFilterProps> {
    /** 清晰度参数（0-1） */
    public clarity: number;
    
    /** 导向滤波窗口半径 */
    public radius: number;
    
    /** 导向滤波正则化参数 */
    public epsilon: number;
    
    /** 场景类型 */
    public sceneType: 'auto' | 'portrait' | 'landscape' | 'text';

    /** 过滤器类型标识 */
    static type = 'Clarity';
    
    /** 过滤器默认参数 */
    static defaults = clarityDefaultValues;
    
    /** WebGL着色器uniform变量列表 */
    static uniformLocations = ['uClarity', 'uRadius', 'uEpsilon', 'uSceneType', 'uTextureSize'];

    /**
     * 构造函数
     * @param options - 过滤器参数
     */
    constructor(options: ClarityFilterProps = {}) {
        super();
        this.clarity = Math.max(0, Math.min(1, options.clarity ?? clarityDefaultValues.clarity));
        this.radius = Math.max(1, Math.min(10, options.radius ?? clarityDefaultValues.radius));
        this.epsilon = Math.max(0.001, Math.min(0.1, options.epsilon ?? clarityDefaultValues.epsilon));
        this.sceneType = options.sceneType ?? clarityDefaultValues.sceneType;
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
     * 使用导向滤波算法实现保边锐化，增强图像细节和边缘
     * @param options - 2D渲染流水线状态（包含图像像素数据）
     */
    applyTo2d({ imageData: { data, width, height } }: T2DPipelineState): void {
        // 如果清晰度为0，不做任何处理
        if (this.clarity === 0) return;
        
        // 根据场景类型调整参数
        this.adjustParamsBySceneType();
        
        // 创建原始图像的副本，用作导向图像
        const origData = new Uint8ClampedArray(data);
        
        // 创建灰度图像（用于计算局部统计量）
        const grayData = new Float32Array(width * height);
        for (let i = 0; i < data.length; i += 4) {
            const idx = i / 4;
            // 计算灰度值（亮度）
            grayData[idx] = (data[i] + data[i + 1] + data[i + 2]) / (3 * 255);
        }
        
        // 计算局部统计量（均值和方差）
        // 使用改进的边界处理方法
        const [means, variances] = calculateLocalStatistics(data, width, height, this.radius);
        
        // 计算导向滤波的系数a和b
        // 对于每个窗口：q = a * I + b，其中I是导向图像，q是输出图像
        const aCoeffs = new Float32Array(width * height);
        const bCoeffs = new Float32Array(width * height);
        
        // 计算a和b系数
        for (let i = 0; i < width * height; i++) {
            const variance = variances[i];
            const mean = means[i];
            
            // 计算a系数：a = variance / (variance + epsilon)
            // 当variance大（边缘区域）时，a接近1，保留边缘
            // 当variance小（平滑区域）时，a接近0，平滑细节
            // 添加安全检查，确保variance不为负值
            const safeVariance = Math.max(0, variance);
            aCoeffs[i] = safeVariance / (safeVariance + this.epsilon);
            
            // 计算b系数：b = (1 - a) * mean
            bCoeffs[i] = (1 - aCoeffs[i]) * mean;
        }
        
        // 应用导向滤波增强
        const clarityStrength = this.clarity;
        
        // 遍历所有像素
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = (y * width + x) * 4;
                const pixelIdx = y * width + x;
                
                // 获取原始RGB值
                const origR = data[idx] / 255;
                const origG = data[idx + 1] / 255;
                const origB = data[idx + 2] / 255;
                
                // 获取a和b系数
                const a = aCoeffs[pixelIdx];
                const b = bCoeffs[pixelIdx];
                
                // 计算边缘强度（a系数越大，越可能是边缘）
                const edgeStrength = Math.min(1, a * 3); // 缩放到0-1范围
                
                // 计算细节增强因子
                // 边缘区域：强化细节（a接近1）
                // 平滑区域：保持平滑（a接近0）
                const detailFactor = this.calculateDetailFactor(a, clarityStrength);
                
                // 计算原始图像与导向滤波结果的差异（细节层）
                const grayVal = grayData[pixelIdx];
                const filteredGray = a * grayVal + b;
                const detail = grayVal - filteredGray;
                
                // 增强细节层
                const enhancedDetail = detail * detailFactor;
                
                // 将增强后的细节添加回原始图像
                // 转换到HSL空间进行处理
                const [h, s, l] = rgbToHsl(origR, origG, origB);
                
                // 仅调整明度通道，保持色相和饱和度不变
                let newL = l + enhancedDetail * clarityStrength;
                
                // 对边缘区域应用额外的对比度增强
                if (edgeStrength > 0.3) {
                    newL = this.applySCurve(newL, clarityStrength * 0.2 * edgeStrength);
                }
                
                // 确保明度在有效范围内
                newL = Math.max(0, Math.min(1, newL));
                
                // 转回RGB空间
                const [newR, newG, newB] = hslToRgb(h, s, newL);
                
                // 更新像素数据
                data[idx] = Math.round(newR * 255);
                data[idx + 1] = Math.round(newG * 255);
                data[idx + 2] = Math.round(newB * 255);
                // Alpha通道保持不变
            }
        }
    }
    
    /**
     * 根据场景类型调整参数
     * 不同场景类型需要不同的参数设置
     */
    private adjustParamsBySceneType(): void {
        // 根据场景类型调整epsilon和radius参数
        switch (this.sceneType) {
            case 'portrait':
                // 人像模式：降低epsilon以保留皮肤细节，适中的radius
                this.epsilon = Math.max(0.001, this.epsilon * 0.8);
                this.radius = Math.max(3, this.radius);
                break;
            case 'landscape':
                // 风景模式：提高epsilon以强化纹理层次，较大的radius
                this.epsilon = Math.min(0.1, this.epsilon * 1.2);
                this.radius = Math.max(5, this.radius);
                break;
            case 'text':
                // 文字模式：低epsilon和小radius以保留锐利边缘
                this.epsilon = Math.max(0.001, this.epsilon * 0.5);
                this.radius = Math.min(3, this.radius);
                break;
            case 'auto':
            default:
                // 自动模式：根据clarity强度动态调整
                // clarity越高，radius略减小以保留更多细节
                if (this.clarity > 0.7) {
                    this.radius = Math.max(2, this.radius * 0.8);
                } else if (this.clarity < 0.3) {
                    this.radius = Math.min(8, this.radius * 1.2);
                }
                break;
        }
        
        // 根据clarity强度调整epsilon
        // clarity越高，epsilon越小，保留更多细节
        this.epsilon = this.epsilon * (1 - this.clarity * 0.3);
    }
    
    /**
     * 计算细节增强因子
     * @param a - 导向滤波a系数
     * @param strength - 清晰度强度
     * @returns 细节增强因子
     */
    private calculateDetailFactor(a: number, strength: number): number {
        // 基础增强因子
        let factor = 1.0 + strength * 3.0;
        
        // 根据a系数调整增强因子
        // a接近1（边缘区域）：强化增强
        // a接近0（平滑区域）：减弱增强
        const edgeWeight = Math.pow(a, 0.5); // 非线性映射
        
        // 最终增强因子
        return factor * (0.5 + edgeWeight * 0.5);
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
     * 判断过滤器是否处于中性状态（无需应用）
     * @returns true：无调节（clarity=0）；false：需应用调节
     */
    isNeutralState(): boolean {
        return this.clarity === 0;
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
        gl.uniform1f(uniformLocations.uClarity, this.clarity);
        gl.uniform1f(uniformLocations.uRadius, this.radius);
        gl.uniform1f(uniformLocations.uEpsilon, this.epsilon);
        gl.uniform1f(uniformLocations.uSceneType, this.sceneType === 'portrait' ? 0 : 
                                                this.sceneType === 'landscape' ? 1 : 
                                                this.sceneType === 'text' ? 2 : 3); // 将场景类型转换为数值
        
        // 获取并传递纹理尺寸（使用画布尺寸）
        const canvas = gl.canvas as HTMLCanvasElement;
        const width = canvas.width;
        const height = canvas.height;
        
        // 传递纹理尺寸
        gl.uniform2f(uniformLocations.uTextureSize, width, height);
    }
}

classRegistry.setClass(Clarity);
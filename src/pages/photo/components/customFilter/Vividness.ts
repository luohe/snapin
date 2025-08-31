import { filters, classRegistry } from 'fabric';
import type {
    T2DPipelineState,
    TWebGLUniformLocationMap,
    TWebGLProgramCacheItem,
    TWebGLPipelineState
} from 'fabric';
import { fragmentSource } from './shaders/vividness';

export interface VividnessFilterProps {
    vividness?: number;
    gaussianRadius?: number;
}

const vividnessDefaultValues: Required<VividnessFilterProps> = {
    vividness: 0,
    gaussianRadius: 1
};

const gaussian = (x: number, radius: number): number => {
    const safeRadius = Math.max(radius, 0.001);
    return Math.exp(-0.5 * (x * x) / (safeRadius * safeRadius)) / (Math.sqrt(2.0 * Math.PI) * safeRadius);
};

export class Vividness extends filters.BaseFilter<"Vividness", VividnessFilterProps> {
    public vividness: number;
    public gaussianRadius: number;

    static type = 'Vividness';
    static defaults = vividnessDefaultValues;

    constructor(options: VividnessFilterProps = {}) {
        super();
        this.vividness = Math.max(0, Math.min(1, options.vividness ?? vividnessDefaultValues.vividness));
        this.gaussianRadius = Math.max(0.5, Math.min(2, options.gaussianRadius ?? vividnessDefaultValues.gaussianRadius));
    }

    getFragmentSource(): string {
        return fragmentSource;
    }

    getCacheKey(): string {
        // 格式：过滤器类型-顶点着色器标识-片段着色器标识
        return `${Vividness.type}-default-${Vividness.type}`;
    }

    applyToWebGL(options: TWebGLPipelineState): void {
        // 调用父类方法完成基础初始化
        super.applyToWebGL(options);
        
        // 1. 获取WebGL上下文（从options.context，而非options.gl）
        const gl = options.context;
        if (!gl) {
            console.error('WebGL上下文获取失败');
            return;
        }

        // 2. 从程序缓存中获取着色器程序（替代getProgram方法）
        // 程序缓存键格式：过滤器类型 + 顶点着色器标识 + 片段着色器标识
        const programKey = `${Vividness.type}-default-${Vividness.type}`;
        const programCacheItem = options.programCache[programKey] as TWebGLProgramCacheItem;
        const program = programCacheItem?.program;
        
        if (!program) {
            console.error(`未找到着色器程序，缓存键：${programKey}`);
            return;
        }

        // 3. 传递uTextureSize uniform变量（纹理尺寸）
        const uTextureSizeLocation = gl.getUniformLocation(program, 'uTextureSize');
        if (uTextureSizeLocation) {
            // 从options获取纹理尺寸（使用sourceWidth/sourceHeight，与类型定义匹配）
            gl.uniform2f(uTextureSizeLocation, options.sourceWidth, options.sourceHeight);
        } else {
            console.warn('未找到uTextureSize uniform变量');
        }
    }

    applyTo2d({ imageData: { data, width, height } }: T2DPipelineState): void {
        const vividness = this.vividness;
        const gaussianRadius = this.gaussianRadius;

        const originalData = new Uint8ClampedArray(data);
        const newData = new Uint8ClampedArray(originalData);

        // 亮度+饱和度调整
        for (let i = 0; i < originalData.length; i += 4) {
            const r = originalData[i];
            const g = originalData[i + 1];
            const b = originalData[i + 2];

            const brightness = 0.299 * r + 0.587 * g + 0.114 * b;
            const exponent = 1.0 + vividness * 0.5;
            let newBrightness = Math.pow(brightness / 255, exponent);
            newBrightness = Math.min(1, Math.max(0, newBrightness)) * 255;

            const gray = 0.299 * r + 0.587 * g + 0.114 * b;
            newData[i] = Math.round(gray + (r - gray) * newBrightness * vividness / 255);
            newData[i + 1] = Math.round(gray + (g - gray) * newBrightness * vividness / 255);
            newData[i + 2] = Math.round(gray + (b - gray) * newBrightness * vividness / 255);
        }

        // Unsharp Mask 锐化
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const centerIndex = (y * width + x) * 4;
                const centerR = newData[centerIndex];
                const centerG = newData[centerIndex + 1];
                const centerB = newData[centerIndex + 2];

                let weightSum = 0.0;
                let blurR = 0.0, blurG = 0.0, blurB = 0.0;

                for (let j = -1; j <= 1; j++) {
                    for (let i = -1; i <= 1; i++) {
                        const neighborX = Math.max(0, Math.min(width - 1, x + i));
                        const neighborY = Math.max(0, Math.min(height - 1, y + j));
                        const neighborIndex = (neighborY * width + neighborX) * 4;

                        const distance = Math.sqrt(i * i + j * j);
                        const weight = gaussian(distance, gaussianRadius);
                        weightSum += weight;

                        blurR += newData[neighborIndex] * weight;
                        blurG += newData[neighborIndex + 1] * weight;
                        blurB += newData[neighborIndex + 2] * weight;
                    }
                }

                weightSum = Math.max(weightSum, 0.001);
                const blurredR = blurR / weightSum;
                const blurredG = blurG / weightSum;
                const blurredB = blurB / weightSum;

                newData[centerIndex] = Math.min(255, Math.max(0, Math.round(centerR + (centerR - blurredR) * vividness * 0.1)));
                newData[centerIndex + 1] = Math.min(255, Math.max(0, Math.round(centerG + (centerG - blurredG) * vividness * 0.1)));
                newData[centerIndex + 2] = Math.min(255, Math.max(0, Math.round(centerB + (centerB - blurredB) * vividness * 0.1)));
            }
        }

        data.set(newData);
    }

    isNeutralState(): boolean {
        return this.vividness === 0;
    }

    sendUniformData(
        gl: WebGLRenderingContext,
        uniformLocations: TWebGLUniformLocationMap
    ): void {
        gl.uniform1f(uniformLocations.uVividness, this.vividness);
        gl.uniform1f(uniformLocations.uGaussianRadius, this.gaussianRadius);
    }
}

classRegistry.setClass(Vividness);

<template>
    <div class="container">
        <div class="header">
            <h1>{{ wellId }}</h1>
            <div class="header-controls">

                <div class="depth-controls">
                    <input type="number" v-model.number="startDepth" placeholder="起始深度" step="0.1" min="0"
                        @keyup.enter="fetchDataByDepth">
                    <span>至</span>
                    <input type="number" v-model.number="endDepth" placeholder="结束深度" step="0.1" :min="startDepth + 0.1"
                        @keyup.enter="fetchDataByDepth">
                    <button @click="fetchDataByDepth" :disabled="loading">查询</button>
                    <button @click="resetDepthRange" :disabled="loading">重置</button>
                </div>
                <div class="timestamp" v-if="timestamp">最后更新: {{ formatTime(timestamp) }}</div>
            </div>
        </div>

        <div class="charts-container-wrapper">
            <div class="multi-charts" ref="contentEl" @scroll="handleScroll">
                <div v-for="(curve, index) in validChartData" :key="index" class="chart-wrapper">
                    <!-- 使用函数式 ref 绑定 -->
                    <div :ref="(el) => { if (el) chartEls[index] = el }" class="chart-container"
                        :style="{ width: chartWidth + 'px' }"></div>
                    <div v-if="index < validChartData.length - 1" class="vertical-divider"></div>
                </div>
            </div>
        </div>

        <div v-if="loading" class="loading-overlay">
            <div class="loading-spinner"></div>
            <p>加载数据中...</p>
        </div>

        <div v-if="error" class="error-message">
            {{ error }}
            <button @click="fetchDataByDepth">重试</button>
        </div>

        <!-- 底部控制区域 -->
        <div class="scroller-controls">
            <!-- 左滚动按钮 -->
            <button class="control-button left" @click="scrollLeft" :disabled="isAtStart">
                <svg viewBox="0 0 24 24">
                    <path d="M15.41 16.59L10.83 12l4.58-4.59L14 6l-6 6 6 6 1.41-1.41z" />
                </svg>
            </button>

            <!-- 滑动条 -->
            <div class="slider-track" ref="trackEl">
                <div class="slider-progress" :style="{ width: progressWidth }"></div>
                <input type="range" class="scroller-slider" v-model="sliderValue" :max="maxScroll"
                    @input="handleSliderInput" @mousedown="isDragging = true" @mouseup="isDragging = false"
                    ref="sliderEl">
            </div>

            <!-- 右滚动按钮 -->
            <button class="control-button right" @click="scrollRight" :disabled="isAtEnd">
                <svg viewBox="0 0 24 24">
                    <path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z" />
                </svg>
            </button>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, computed, shallowRef, watch } from 'vue'
import * as echarts from 'echarts'

// 在<script setup>顶部添加
const NULL_VALUE = -999.25 // 系统无效值标识
const NULL_DISPLAY_VALUE = 0 // 显示替代值
const API_BASE = '/api'
const API_ENDPOINT = '/log/getDataByDept'

// 响应式变量
const chartEls = ref([])
const chartInstances = shallowRef([])
const loading = ref(false)
const error = ref(null)
const rawData = ref([])
const wellId = ref('')
const timestamp = ref('')
const chartWidth = ref(320) // 每个图表的固定宽度

const contentEl = ref(null)
const sliderEl = ref(null)
const trackEl = ref(null)
// 状态数据
const sliderValue = ref(0)
const maxScroll = ref(100)
const isDragging = ref(false)

// 测井曲线配置（与数据库字段对应）
const curveConfigs = [
    { field: 'gamma', name: '伽马', color: '#FF6B6B' },
    { field: 'density', name: '密度', color: '#4ECDC4' },
    { field: 'neutron', name: '中子', color: '#6C5CE7' },
    { field: 'vp', name: '纵波速度', color: '#81C784' },
    { field: 'vs', name: '横波速度', color: '#FFD54F' },
    { field: 'deep_resistance', name: '深电阻率', color: '#E57373' },
    { field: 'medium_resistance', name: '中电阻率', color: '#FF2626' },
    { field: 'shallow_resistance', name: '浅电阻率', color: '#45B7AF' },
    { field: 'sp', name: '自然电位', color: '#5B4BDA' },
    { field: 'caliper', name: '井径', color: '#66BB6A' },
    { field: 'pe_index', name: '光电吸收截面指数', color: '#FFCA28' },
    { field: 'porosity', name: '孔隙度', color: '#EF5350' },
    { field: 'permeability', name: '渗透率', color: '#4CAF50' },
    { field: 'water_saturation', name: '含水饱和度', color: '#2196F3' },
    { field: 'shale_content', name: '泥质含量', color: '#9C27B0' }
]



// 计算属性
const progressWidth = computed(() => {
    return maxScroll.value > 0 ? `${(sliderValue.value / maxScroll.value) * 100}%` : '0%'
})

const isAtStart = computed(() => sliderValue.value <= 0)
const isAtEnd = computed(() => sliderValue.value >= maxScroll.value)

// 初始化
onMounted(() => {
    updateMaxScroll()
    window.addEventListener('resize', updateMaxScroll)
})

// 方法
const updateMaxScroll = () => {
    if (contentEl.value) {
        maxScroll.value = Math.max(
            1,
            contentEl.value.scrollWidth - contentEl.value.clientWidth
        )
        // 确保滑块值不超过最大值
        if (sliderValue.value > maxScroll.value) {
            sliderValue.value = maxScroll.value
        }
    }
}

const handleScroll = () => {
    if (!isDragging.value && contentEl.value) {
        sliderValue.value = contentEl.value.scrollLeft
    }
}

const handleSliderInput = () => {
    if (contentEl.value) {
        contentEl.value.scrollLeft = sliderValue.value
    }
}

const scrollTo = (position) => {
    if (contentEl.value) {
        contentEl.value.scrollTo({
            left: position,
            behavior: 'smooth'
        })
    }
}

const scrollLeft = () => {
    const newPos = Math.max(0, sliderValue.value - 200)
    scrollTo(newPos)
}

const scrollRight = () => {
    const newPos = Math.min(maxScroll.value, sliderValue.value + 200)
    scrollTo(newPos)
}

const getItemColor = (index) => {
    const colors = [
        '#FF6B6B', '#4ECDC4', '#6C5CE7', '#81C784',
        '#FFD54F', '#E57373', '#FF2626', '#45B7AF',
        '#5B4BDA', '#66BB6A', '#FFCA28', '#EF5350',
        '#4CAF50', '#2196F3', '#9C27B0', '#FF9800',
        '#795548', '#607D8B', '#00BCD4', '#9C27B0'
    ]
    return colors[(index - 1) % colors.length]
}

// 监听内容变化
watch(sliderValue, (newVal) => {
    if (isDragging.value && contentEl.value) {
        contentEl.value.scrollLeft = newVal
    }
})




// 计算处理后的图表数据
const validChartData = computed(() => {
    return curveConfigs
        .map(config => {
            const dataPoints = rawData.value
                .map(item => ({
                    depth: item.depth,
                    value: item[config.field] ?? null,
                    // 显示时替换NULL_VALUE
                    displayValue: item[config.field] === NULL_VALUE ? NULL_DISPLAY_VALUE : item[config.field]
                }))
                .sort((a, b) => a.depth - b.depth);

            // 检查该曲线是否有有效数据
            const hasValidData = dataPoints.some(d => d.value !== null);

            return hasValidData ? {
                title: config.name,

                data: dataPoints,
                minValue: hasValidData ? Math.min(...dataPoints.map(d => d.value).filter(v => v !== null)) : 0,
                maxValue: hasValidData ? Math.max(...dataPoints.map(d => d.value).filter(v => v !== null)) : 1,
                color: config.color
            } : null;
        })
        .filter(Boolean); // 过滤掉返回null的配置项
});

// 深度范围控制
const startDepth = ref(240)
const endDepth = ref(250)
const defaultStartDepth = 240
const defaultEndDepth = 250


// 格式化时间
const formatTime = (isoString) => {
    return new Date(isoString).toLocaleString()
}

// 获取数据的方法
const fetchDataByDepth = async () => {
    try {
        loading.value = true
        error.value = null
        console.log("请求参数:", { start: startDepth.value, end: endDepth.value }) // 新增参数日志

        const url = `${API_BASE}${API_ENDPOINT}?start_dept=${startDepth.value}&stop_dept=${endDepth.value}`

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'  // 新增内容类型
            }
        })

        if (!response.ok) throw new Error(`HTTP ${response.status}`)

        const result = await response.json()
        console.log('完整API响应:', result)

        // 新增响应结构校验
        if (!result.data || !Array.isArray(result.data)) {
            throw new Error('无效的API响应结构')
        }

        processWellData(result.data)
    } catch (err) {
        console.error('API请求失败:', err)
        error.value = `数据加载失败: ${err.message}`
        useFallbackData()  // 确保使用后备数据
    } finally {
        loading.value = false
    }
}

// 重置深度范围
const resetDepthRange = () => {
    startDepth.value = defaultStartDepth
    endDepth.value = defaultEndDepth
    fetchDataByDepth()
}

// 处理井数据
const processWellData = (data) => {
    if (!Array.isArray(data) || data.length === 0) {
        console.error('无效数据:', data)
        throw new Error('未获取到有效数据，请检查查询参数')
    }

    // 增强数据字段校验
    const firstItem = data[0]
    wellId.value = (firstItem?.wellLogId || '未知井号').replace(/\.LAS$/i, '')

    // 新增数据过滤
    rawData.value = data.filter(item =>
        item.depth >= startDepth.value &&
        item.depth <= endDepth.value
    )

    if (rawData.value.length === 0) {
        throw new Error('当前深度范围内无有效数据')
    }

    timestamp.value = new Date().toISOString()
    updateCharts()
}

// 使用后备数据
const useFallbackData = () => {
    console.warn('使用后备数据')

    wellId.value = 'DEMO'
    timestamp.value = new Date().toISOString()

    // 生成模拟数据
    rawData.value = Array.from({ length: 100 }, (_, i) => {
        const depth = startDepth.value + i * ((endDepth.value - startDepth.value) / 100)
        return {
            well_log_id: 'DEMO',
            depth,
            gamma: 30 + Math.random() * 70,
            density: 2 + Math.random() * 0.8,
            neutron: 0.1 + Math.random() * 0.3,
            vp: 3000 + Math.random() * 2000,
            vs: 1500 + Math.random() * 1000,
            deep_resistance: Math.random() > 0.3 ? 10 + Math.random() * 100 : null,
            medium_resistance: Math.random() > 0.3 ? 5 + Math.random() * 50 : null,
            shallow_resistance: Math.random() > 0.3 ? 1 + Math.random() * 10 : null,
            sp: null,
            caliper: null,
            pe_index: null,
            porosity: null,
            permeability: null,
            water_saturation: null,
            shale_content: null
        }
    })

    updateCharts()
}

// 图表配置生成
const getChartOption = (curveData, index) => {

    // 1. 确保有有效数据
    const validData = curveData.data.filter(d => d.value !== null);
    if (validData.length === 0) return null;

    const { title, data, minValue, maxValue, color } = curveData
    const range = maxValue - minValue
    const showYAxis = index % 1 === 0 // 每3个图表显示一个Y轴

    return {
        title: {
            text: curveData.title,
            left: 'center',
            top: '5%',
            textStyle: {
                color,
                fontSize: 12,
                fontWeight: 'bold'
            }
        },
        xAxis: {
            type: 'value',
            position: 'top',
            min: minValue,
            max: maxValue,
            axisLine: { onZero: false },
            axisLabel: {
                color: '#666',
                fontSize: 9,
                formatter: value => {
                    if (range > 1000) return value.toFixed(0)
                    if (range > 100) return value.toFixed(1)
                    return value.toFixed(2)
                }
            }
        },
        yAxis: {
            type: 'category',
            inverse: true,
            show: showYAxis,
            axisLine: {
                show: showYAxis,
                lineStyle: { color: '#999' }
            },
            axisTick: {
                show: showYAxis,
                alignWithLabel: true
            },
            axisLabel: {
                show: showYAxis,
                color: '#666',
                fontSize: 9,
                margin: 8,
                formatter: value => `${value}m`
            },
            data: [...new Set(data.map(item => item.depth))].sort((a, b) => a - b)
        },
        series: [
            {
                type: 'line',
                symbol: 'none',
                data: data.map(d => d.displayValue ?? null), // 关键修复点
                itemStyle: {
                    color
                },
                lineStyle: {
                    width: 1.5
                },
                areaStyle: {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: `${color}80` },
                        { offset: 1, color: `${color}10` }
                    ])
                },
                label: {
                    show: false
                }
            }
        ],
        grid: {
            left: showYAxis ? '15%' : '8%',
            right: '3%',
            top: '15%',
            bottom: '5%',
            containLabel: true
        },
        tooltip: {
            trigger: 'axis',
            axisPointer: {
                type: 'line'
            },
            formatter: params => {
                const depth = params[0].dataIndex;
                const value = params[0].value ?? '无数据'; // 处理无效值
                return `深度: ${data[depth].depth.toFixed(2)}m<br/>
                  ${title}: ${params[0].value}`
            }
        }
    }
}

// 更新图表
const updateCharts = async () => {
    await nextTick() // 确保DOM更新完成
    console.log("开始更新图表，validChartData 长度:", validChartData.value.length);
    console.log("chartEls 长度:", chartEls.value.length)

    // 清理旧实例
    chartInstances.value.forEach(instance => instance?.dispose())
    chartInstances.value = []

    // 初始化新图表
    validChartData.value.forEach((curve, index) => {
        // 跳过没有有效数据的图表
        if (!curve.data.some(d => d.value !== null)) return;
        const el = chartEls.value[index]
        if (!el) {
            console.error(`图表容器未找到: ${curve.title} (索引 ${index})`)
            return
        }

        const chart = echarts.init(el)
        chart.setOption(getChartOption(curve, index), true)
        chartInstances.value[index] = chart
        console.log(`图表 ${index} (${curve.title}) 初始化成功`)
    })

    console.log("图表更新完成")
}

watch(validChartData, (newVal) => {
    console.log('图表数据变化:', newVal.map(c => c.title))
    nextTick(() => {
        console.log('当前DOM引用状态:',
            chartEls.value.map((el, i) =>
                el ? `[${i}] 已绑定` : `[${i}] 未绑定`
            )
        )
    })
}, { deep: true })



// 组件挂载
onMounted(() => {
    fetchDataByDepth()


    // 窗口大小调整监听
    const resizeHandler = () => {
        chartInstances.value.forEach(instance => {
            try {
                instance?.resize()
            } catch (err) {
                console.error('图表重绘失败:', err)
            }
        })
    }
    window.addEventListener('resize', resizeHandler)

    // 组件卸载清理
    onUnmounted(() => {
        window.removeEventListener('resize', resizeHandler)
        chartInstances.value.forEach(instance => {
            try {
                instance?.dispose()
            } catch (err) {
                console.error('图表销毁失败:', err)
            }
        })
    })
})
</script>

<style scoped>
.container {
    margin: 20px;
    /* 外边距 */
    padding: 15px;
    /* 内边距 */
    border-radius: 12px;
    /* 圆角 */
    background: white;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
    width: calc(100% - 40px);
    /* 自动减去 margin */
    height: calc(100vh - 180px);
    display: flex;
    flex-direction: column;
    font-family: Arial, sans-serif;

    overflow-y: auto;
    /* 允许垂直滚动 */
    box-sizing: border-box;
    /* 关键修复：包含 padding */
}

.header {
    padding: 15px 20px;
    background: #eaf1f200;
    color: #2c3738;
    text-align: center;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    flex-shrink: 0;
}

.header-controls {
    display: flex;
    align-items: center;
    gap: 20px;
    /* 控制 depth-controls 和 timestamp 的间距 */
}


.header h1 {
    margin: 0;
    font-size: 1.5em;
    font-weight: bold;
    color: inherit;
}

.timestamp {
    margin-top: 10px;
    margin-left: auto;
    font-size: 0.9em;
    opacity: 0.9;
    color: #2c3738;
    white-space: nowrap;
    /* 防止换行 */
}

.depth-controls {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin-top: 15px;
    padding: 10px;
    background: rgba(255, 255, 255, 0);
    border-radius: 4px;
}

.depth-controls input {
    width: 100px;
    padding: 6px 10px;
    border: 1px solid #c7c7c7;
    border-radius: 4px;
    text-align: center;
    font-size: 0.9em;
}

.depth-controls button {
    padding: 6px 12px;
    background: rgb(225, 233, 239);
    color: #2c3738;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.9em;
    transition: all 0.2s;
}

.depth-controls button:hover {
    background: #f0f0f0;
}

.depth-controls button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

.charts-container-wrapper {
    flex: 1;
    height: calc(100% - 120px);
    /* 根据实际头部高度调整 */
    overflow: hidden;
    position: relative;
}

.multi-charts {
    display: flex;
    padding: 15px 5px 25px;
    /* 底部增加空间 */
    background: #f8f9fa;
    box-sizing: border-box;
    overflow-x: auto;
    overflow-y: hidden;
    min-height: 100%;
    width: 100%;
    scrollbar-width: thin;
    -ms-overflow-style: auto;
}

.chart-wrapper {
    position: relative;
    height: 100%;
    min-width: 300px;
    box-sizing: border-box;
    padding: 0 5px;
    display: flex;
    flex-direction: column;
}

.chart-container {
    width: 100%;
    height: 100%;
    min-height: 500px;
    background: white;
    border: 1px solid red;
    /* 添加边框以便调试 */
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    overflow: hidden;
}

.vertical-divider {
    position: absolute;
    right: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 1px;
    height: 90%;
    background: #e0e0e0;
    z-index: 2;
}

.loading-overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(255, 255, 255, 0.8);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 100;
}

.loading-spinner {
    width: 40px;
    height: 40px;
    border: 4px solid #f3f3f3;
    border-top: 4px solid #4CAF50;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin-bottom: 10px;
}

@keyframes spin {
    0% {
        transform: rotate(0deg);
    }

    100% {
        transform: rotate(360deg);
    }
}

.error-message {
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    padding: 10px 20px;
    background: #FF6B6B;
    color: white;
    border-radius: 4px;
    display: flex;
    align-items: center;
    gap: 10px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
    z-index: 100;
}

.error-message button {
    padding: 4px 8px;
    background: white;
    color: #FF6B6B;
    border: none;
    border-radius: 3px;
    cursor: pointer;
}

/* 滚动条样式 */
.multi-charts::-webkit-scrollbar {
    height: 8px;
    width: 8px;
}

.multi-charts::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 4px;
}

.multi-charts::-webkit-scrollbar-thumb {
    background: #888;
    border-radius: 4px;
}

.multi-charts::-webkit-scrollbar-thumb:hover {
    background: #2c3738;
}

/* 控制区域样式 */
.scroller-controls {
    display: flex;
    align-items: center;
    padding: 15px 20px;
    background: white;
    border-top: 1px solid rgba(0, 0, 0, 0.05);
}

/* 按钮样式 */
.control-button {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: white;
    border: none;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    cursor: pointer;
    transition: all 0.3s ease;
    color: #4CAF50;
}

.control-button:hover:not(:disabled) {
    background: #4CAF50;
    color: white;
    transform: scale(1.1);
}

.control-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.control-button svg {
    width: 24px;
    height: 24px;
    fill: currentColor;
}

/* 滑动条轨道样式 */
.slider-track {
    flex: 1;
    height: 8px;
    margin: 0 15px;
    position: relative;
    border-radius: 4px;
    background: rgba(0, 0, 0, 0.05);
    overflow: hidden;
}

.slider-progress {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    background: linear-gradient(90deg, #4CAF50, #8BC34A);
    border-radius: 4px;
    transition: width 0.2s ease;
}

/* 滑动条样式 */
.scroller-slider {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
    z-index: 2;
}

/* 自定义滑块拇指 */
.slider-track::after {
    content: '';
    position: absolute;
    left: v-bind(progressWidth);
    top: 50%;
    transform: translate(-50%, -50%);
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: white;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
    border: 2px solid #4CAF50;
    transition: left 0.2s ease;
    z-index: 1;
}

/* 响应式设计 */
@media (max-width: 768px) {
    .horizontal-scroller-container {
        height: 300px;
    }

    .content-item {
        flex: 0 0 200px;
        padding: 15px;
    }

    .item-number {
        font-size: 24px;
    }

    .item-text {
        font-size: 14px;
    }
}

@media (max-width: 968px) {
    .multi-charts {
        flex-direction: column;
        overflow-x: hidden;
        overflow-y: auto;
    }

    .chart-wrapper {
        width: 100% !important;
        min-width: 100%;
        height: 300px;
        margin-bottom: 10px;
    }

    .vertical-divider {
        display: none;
    }

    .depth-controls {
        flex-wrap: wrap;
    }

    .depth-controls input {
        width: 80px;
    }
}
</style>
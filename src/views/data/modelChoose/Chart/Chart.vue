<template>
    <div class="geology-configurator">
        <div class="config-panel">
            <section class="config-section">
                <h3 class="section-title">粘度换算图</h3>
                <div>
                    <p>当前矿化度范围：{{ salinityRange.min }}ppm - {{ salinityRange.max }}ppm （间隔：{{ salinityRange.interval
                        }}ppm）</p>
                    <p>当前温度范围：{{ temperatureRange.min }}℃ - {{ temperatureRange.max }}℃ （间隔：{{ temperatureRange.interval
                        }}℃）</p>
                </div>
                <div ref="chartRef" class="chart-container"></div>
            </section>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import * as echarts from 'echarts';
import { useRoute, useRouter } from 'vue-router';
const route = useRoute()



const props = defineProps({
    salinityMin: { type: [Number, String], default: 0 },
    salinityMax: { type: [Number, String], default: 10000 },
    tempMin: { type: [Number, String], default: -50 },  // 修正默认值与输入面板一致
    tempMax: { type: [Number, String], default: 250 },
    salinityInterval: { type: [Number, String], default: 1000 },
    tempInterval: { type: [Number, String], default: 20 }
})

// 转换为数值类型
const salinityRange = ref({
    min: Number(props.salinityMin),
    max: Number(props.salinityMax),
    interval: Number(props.salinityInterval)
})

const temperatureRange = ref({
    min: Number(props.tempMin),
    max: Number(props.tempMax),
    interval: Number(props.tempInterval)
})

const chartRef = ref(null)
let chartInstance = null


// 图表生成函数
const generateChartData = () => {
    //  生成温度序列（X轴）
    const tempSteps = Array.from(
        { length: (temperatureRange.value.max - temperatureRange.value.min) / temperatureRange.value.interval + 1 },
        (_, i) => (temperatureRange.value.min + i * temperatureRange.value.interval).toFixed(2)
    )

    // 生成矿化度序列（不同曲线）
    const salinitySteps = Array.from(
        {
            length: Math.ceil(
                (salinityRange.value.max - salinityRange.value.min) / salinityRange.value.interval
            ) + 1
        },
        (_, i) => {
            const value = salinityRange.value.min + i * salinityRange.value.interval
            return Math.min(value, salinityRange.value.max)  // 新增最大值保护
        }
    )

    // 物理公式实现（ 粘度换算公式）
    const calculateViscosity = (temp, salinity) => {
        const prefix = 1 + 2.0833 * salinity * 1e-6
        const exponent = 0.55 - 0.0243 * temp + 0.642e-4 * Math.pow(temp, 2)
        return +(prefix * Math.exp(exponent)).toFixed(2)
    }

    return salinitySteps.map(salinity => ({
        name: `${salinity}ppm`,
        type: 'line',
        data: tempSteps.map(temp => calculateViscosity(temp, salinity))
    }))
}

// 更新图表配置
const updateChart = () => {

    // 获取所有数据点用于计算范围
    const allDataPoints = generateChartData()
        .flatMap(series => series.data)
        .filter(v => !isNaN(v))

    // 计算最大最小值（增加10%边距）
    const dataMin = Math.floor(Math.min(...allDataPoints) * 0.9 * 10) / 10
    const dataMax = Math.ceil(Math.max(...allDataPoints) * 1.1 * 10) / 10

    // 自动计算刻度间隔（基于数据范围）
    const range = dataMax - dataMin
    const interval = range <= 1 ? 0.2 :
        range <= 2 ? 0.5 :
            Math.ceil(range / 5 * 2) / 2

    const option = {
        xAxis: {
            type: 'category',
            name: '温度 (℃)',
            data: Array.from(
                { length: (temperatureRange.value.max - temperatureRange.value.min) / temperatureRange.value.interval + 1 },
                (_, i) => temperatureRange.value.min + i * temperatureRange.value.interval
            ),
            axisLine: {
                lineStyle: {
                    color: "#2c3e50",
                    width: 1
                }
            }
        },
        yAxis: {
            name: '粘度 (cp)',
            min: dataMin,
            max: dataMax,
            interval: interval,
            axisLine: {
                show: true,  // 强制显示轴线
                lineStyle: {
                    color: '#2c3e50',
                    width: 1
                }
            },
            axisTick: {
                show: true,  // 显示刻度线
                alignWithLabel: true
            },
            splitLine: {
                show: true,
                lineStyle: {
                    color: '#e8e8e8',
                    type: 'dashed'
                }
            },
            axisLabel: {
                show: true,  // 确保标签显示
                color: '#2c3e50',
                fontSize: 12,
                formatter: value => value.toFixed(1)  // 统一保留1位小数
            }
        },
        series: generateChartData()
    }
    chartInstance.setOption(option)
}

// 监听参数变化
watch([salinityRange, temperatureRange], () => {
    if (chartInstance) {
        updateChart()
        chartInstance.resize()
    }
})

// 初始化图表
const initChart = () => {
    if (!chartRef.value) return

    chartInstance = echarts.init(chartRef.value)

    // 基础配置项
    const option = {
        title: {
            text: '粘度换算图',
            left: 'center',
            textStyle: {
                fontSize: 18,
                color: '#2c3e50'
            }
        },
        tooltip: {
            trigger: 'axis',
            formatter: params => {
                return `温度: ${params[0].name}℃<br/>` +
                    params.map(item =>
                        `${item.marker} ${item.seriesName}: ${item.value} cp`
                    ).join('<br/>')
            }
        },
        legend: {
            type: 'scroll',
            right: 20,
            top: 30,
            orient: 'vertical',
            itemHeight: 14
        },
        grid: {
            left: 80,
            right: 140,
            bottom: 30,
            containLabel: true
        },
        xAxis: {
            type: 'category',
            name: '温度 (℃)',
            nameLocation: 'center',
            nameGap: 25,
            axisLabel: {
                formatter: value => Number(value).toFixed(1)
            },
            axisLine: {
                lineStyle: {
                    color: '#2c3e50'  // 确保初始化颜色一致
                }
            }
        },
        yAxis: {
            type: 'value',
            name: '粘度 (cp)',
            min: 0,
            max: 1.2,  // 覆盖动态计算
            interval: 0.2,  // 设置刻度间隔
            axisLine: {
                lineStyle: {
                    color: '#2c3e50'
                }
            }
        },
        series: generateChartData(),
        color: ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452', '#9a60b4', '#ea7ccc']
    }
    chartInstance.setOption(option)
}

// 生命周期钩子
onMounted(() => {
    initChart()
    updateChart() // 初始化后立即生成图表
    window.addEventListener('resize', () => chartInstance?.resize())
})

// 卸载清理
// onBeforeUnmount(() => {
//     chartInstance?.dispose()
//     window.removeEventListener('resize', () => chartInstance?.resize())
// })

// 在script setup顶部添加调试代码
console.log('接收的矿化度间隔:', props.salinityInterval)
console.log('接收的温度间隔:', props.tempInterval)

</script>

<style lang="scss" scoped>
.geology-configurator {
    display: flex;
    flex-direction: column;
    min-height: 600px;
    width: 100%;
    height: calc(100vh - var(--breadcrumb-height, 0px));
    overflow: hidden;
    padding: 20px;
    box-sizing: border-box;

    .config-panel {
        flex: 1;
        display: flex;
        flex-direction: column;
        height: 100%;
        background: white;
        border-radius: 8px;
        padding: 20px;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);

        .section-title {
            color: #2c3e50;
            font-size: 16px;
            margin-bottom: 16px;
            padding-bottom: 8px;
            border-bottom: 1px solid #eee;
        }

        .config-section {
            flex: 1;
            display: flex;
            flex-direction: column;
            padding-bottom: 20px;

            >div:first-child {
                // 文字描述区域
                flex-shrink: 0; // 禁止收缩
                margin-bottom: 12px; // 增加与图表的间距
            }

            .chart-container {
                flex: 1;
                height: auto !important;
                min-height: 300px;
                margin-top: 20px;
                margin: 10px -10px 0;
                background: #f8f9fa;
                border-radius: 6px;
                box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.05);
                overflow: hidden;

                &:deep(div[data-zr-dom-id]) {
                    border-radius: 6px;
                }
            }
        }


    }
}
</style>
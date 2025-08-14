<template>
    <div class="geology-configurator">
        <div class="config-panel">
            <section class="config-section">
                <h3 class="section-title">气水相对渗透率曲线</h3>
                <el-button type="primary" size="small" @click="handleExport" :loading="isLoading">
                    导出实验报告
                </el-button>
                <div ref="chartRef" class="chart-container"></div>
            </section>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import * as echarts from 'echarts'
import { ElMessage } from 'element-plus'
import {
    getRelativePermeabilityData,
    downloadRelativePermeabilityReport
} from '@/api/download'
import { useRoute } from 'vue-router'


const route = useRoute()
// 左侧表格数据（需与实际实验数据一一对应）
const defaultData = [
    { Sw: 33.25, Krg: 1, Krw: 0 },
    { Sw: 44.35, Krg: 0.1293, Krw: 0.0273 },
    { Sw: 54, Krg: 0.0588, Krw: 0.0669 },
    { Sw: 62.68, Krg: 0.0176, Krw: 0.0893 },
    { Sw: 69.44, Krg: 0.0091, Krw: 0.1604 },
    { Sw: 75.23, Krg: 0.0024, Krw: 0.1835 },
    { Sw: 79.09, Krg: 0.0016, Krw: 0.2571 },
    { Sw: 81.99, Krg: 0.0008, Krw: 0.2781 },
    { Sw: 84.88, Krg: 0.0007, Krw: 0.3111 },
    { Sw: 86.81, Krg: 0.0005, Krw: 0.3223 },
    { Sw: 88.74, Krg: 0.0004, Krw: 0.3764 },
    { Sw: 89.71, Krg: 0.0002, Krw: 0.4496 },
]

const tableData = ref([...defaultData])
const chartRef = ref(null) // 图表容器的 DOM 引用
let chartInstance = null
const isLoading = ref(false)


// 从后端获取数据
const fetchData = async () => {
    try {
        isLoading.value = true
        ElMessage.info('正在加载渗透率数据...')

        const response = await getRelativePermeabilityData(route.query.well)
        tableData.value = response.length > 0 ? response : defaultData

    } catch (error) {
        console.error('接口请求失败，使用本地数据:', error)
        tableData.value = defaultData
    } finally {
        isLoading.value = false
    }
}

const initChart = () => {
    if (!chartRef.value) return

    chartInstance = echarts.init(chartRef.value)
    const xData = tableData.value.map((item) => item.Sw)
    const option = {
        // 标题与副标题
        title: {
            text: '水-气相对渗透率曲线',
            subtext: '非稳态法',
            left: 'center',
            textStyle: { fontSize: 16, fontWeight: 'bold' },
            subtextStyle: { fontSize: 14 },
        },
        //  tooltip 鼠标悬浮提示
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'cross' }, // 十字准星样式
        },
        // 图例（区分两条曲线）
        legend: {
            data: ['气相相对渗透率(Krg)', '水相相对渗透率(Krw)'],
            left: 'left',
        },
        // X 轴：含水饱和度
        xAxis: {
            type: 'category',
            name: '含水饱和度/%',
            data: xData,
            axisLabel: { formatter: '{value}' }, // 格式化刻度标签
        },
        // Y 轴：相对渗透率
        yAxis: {
            type: 'value',
            name: '相对渗透率',
            axisLabel: { formatter: '{value}' },
        },
        // 数据系列（两条折线）
        series: [
            {
                name: '气相相对渗透率(Krg)',
                type: 'line',
                data: tableData.value.map((item) => item.Krg), // 提取 Krg 数据
                symbol: 'circle', // 标记点样式（圆形）
                itemStyle: { color: '#4895ef' }, // 蓝色，对应原图 Krg 曲线
            },
            {
                name: '水相相对渗透率(Krw)',
                type: 'line',
                data: tableData.value.map((item) => item.Krw), // 提取 Krw 数据
                symbol: 'diamond', // 标记点样式（菱形）
                itemStyle: { color: '#ff6b6b' }, // 红色，对应原图 Krw 曲线
            },
        ],
        // 右上角标注“样号 + 孔隙度”
        graphic: [
            {
                type: 'text',
                left: 'right',
                top: 'top',
                distance: 10, // 与边缘的距离
                style: {
                    text: '样号：DF13-2,DF14-08\n孔隙度：11.31%',
                    fontSize: 12,
                    backgroundColor: 'rgba(255,255,255,0.8)', // 半透明白底
                    padding: [5, 8], // 内边距
                    borderColor: '#ccc',
                    borderWidth: 1,
                    borderRadius: 4, // 圆角
                },
            },
        ],
    }
    chartInstance.setOption(option)
}

// 导出报告
const handleExport = async () => {
    try {
        await downloadRelativePermeabilityReport(route.query.well)
        ElMessage.success('导出报告成功')
    } catch (error) {
        ElMessage.error('导出失败: ' + (error.message || '服务器错误'))
    }
}


onMounted(async () => {
    await fetchData()
    initChart()  // 数据加载完成后初始化图表
    window.addEventListener('resize', () => chartInstance?.resize())
})

// onBeforeUnmount(() => {
//     chartInstance?.dispose()
//     window.removeEventListener('resize', () => chartInstance?.resize())
// })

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

.panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
}
</style>
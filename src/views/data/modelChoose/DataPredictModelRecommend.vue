<template>
    <div class="geology-configurator">
        <div class="config-panel full-width-panel">
            <!-- 顶部标题栏 -->
            <div class="header-bar">
                <el-icon class="header-icon">
                    <Position />
                </el-icon>
                <h2 class="main-title">模型推荐</h2>
            </div>

            <!-- 滚动内容区（高度不够时出现滚动条） -->
            <div class="content-scroll">
                <!-- 1. 数据画像与分簇匹配 -->
                <el-row :gutter="20" class="section-row">
                    <el-col :span="12">
                        <el-card class="chart-card">
                            <template #header>
                                <div class="card-title">数据画像（雷达图）</div>
                            </template>
                            <div ref="radarChart" class="chart-container"></div>
                        </el-card>
                    </el-col>
                    <el-col :span="12">
                        <el-card class="chart-card">
                            <template #header>
                                <div class="card-title">分簇匹配（柱状图）</div>
                            </template>
                            <div ref="barChart" class="chart-container"></div>
                        </el-card>
                    </el-col>
                </el-row>

                <!-- 2. 匹配结果可视化 -->
                <el-row :gutter="20" class="section-row">
                    <el-col :span="12">
                        <el-card class="chart-card">
                            <template #header>
                                <div class="card-title">聚类分布（散点图）</div>
                            </template>
                            <div ref="scatterChart" class="chart-container"></div>
                        </el-card>
                    </el-col>
                    <el-col :span="12">
                        <el-card class="match-card">
                            <template #header>
                                <div class="card-title">最佳匹配构成</div>
                            </template>
                            <div class="match-content">
                                <p class="match-desc">{{ bestMatch.text }}</p>
                                <div class="well-list">
                                    <span v-for="(well, idx) in bestMatch.wells" :key="idx">{{ well }}</span>
                                </div>
                            </div>
                        </el-card>
                    </el-col>
                </el-row>

                <!-- 3. 模型推荐区 -->
                <el-card class="model-card recommended-model">
                    <template #header>
                        <div class="card-title">
                            <span>⭐ 系统推荐模型</span>
                        </div>
                    </template>
                    <div class="model-info">
                        <div class="model-name">
                            <el-checkbox v-model="recommendedModel.selected" disabled>
                                {{ recommendedModel.name }} - {{ recommendedModel.type }}
                            </el-checkbox>
                        </div>
                        <div class="model-metrics">
                            训练集 R²: {{ recommendedModel.metrics.r2 }}&emsp;
                            特征重合度: {{ recommendedModel.metrics.featureOverlap }}%&emsp;
                            重复度: {{ recommendedModel.metrics.repeat }}%
                        </div>
                    </div>
                </el-card>

                <el-card class="model-card other-models">
                    <template #header>
                        <div class="card-title">其他可用模型</div>
                    </template>
                    <div class="model-item" v-for="model in otherModels" :key="model.name">
                        <el-checkbox v-model="model.selected">{{ model.name }} - {{ model.type }}</el-checkbox>
                        <div class="model-metrics">
                            训练集 R²: {{ model.metrics.r2 }}&emsp;
                            特征重合度: {{ model.metrics.featureOverlap }}%&emsp;
                            重复度: {{ model.metrics.repeat }}%
                        </div>
                    </div>
                </el-card>

                <!-- 底部操作按钮 -->
                <div class="button-bar">
                    <el-button type="default" icon="el-icon-arrow-left" @click="goBackToDataDrivePredict">
                        返回修改特征
                    </el-button>
                    <el-button type="primary" icon="el-icon-arrow-right" @click="goToPredictAnalytics">
                        开始预测
                    </el-button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router' // 引入 nextTick
import { Position } from '@element-plus/icons-vue'
import * as echarts from 'echarts' // 引入 ECharts

const router = useRouter()
const route = useRoute()
// ---------------------- 模拟数据 ----------------------
const radarData = {
    indicator: [
        { name: '上升期速率(标准化值)', max: 80 },
        { name: '含水率期限(%)', max: 80 },
        { name: '渗透率(毫达西)', max: 80 }
    ],
    data: [{ value: [60, 20, 70], name: '你的数据画像' }]
}

const barData = {
    categories: ['高渗高压藏', '低渗低压藏', '正常储层'],
    series: [{ name: '与各类型的距离(越小匹配)', data: [0.25, 0.9, 0.95], color: '#41b883' }]
}

const scatterData = {
    datasets: [
        { name: '数据集-C1', data: [[-4, 3], [-2, 2], [-1, 1], [0, 0], [1, -1], [2, -2], [3, -3]], color: '#6699ff' },
        { name: '数据集-C2', data: [[-3, 1], [-1, 2], [1, 3], [3, 2]], color: '#99cc99' },
        { name: '数据集-C3', data: [[-2, -1], [0, -2], [2, -3], [4, -4]], color: '#ffcc66' },
        { name: '你的数据', data: [[-1, -3], [1, -1], [3, 1], [5, 3]], color: '#ff6666' }
    ]
}

const bestMatch = {
    text: '高渗高压藏\n主要特征为高渗透率和高压差，适合使用考虑应力敏感的模型。\n该组合 52 口井对比(部分展示):',
    wells: [
        'DB-Well-101', 'DB-Well-102', 'DB-Well-103',
        'DB-Well-104', 'DB-Well-105', 'DB-Well-106',
        'DB-Well-107', 'DB-Well-108', 'DB-Well-109',
        'DB-Well-110', 'DB-Well-111', 'DB-Well-112'
    ]
}

const recommendedModel = ref({
    name: '随机森林-C1',
    type: '回归',
    metrics: { r2: 0.920, featureOverlap: 0.0, repeat: 55.2 },
    selected: true
})

const otherModels = ref([
    {
        name: 'SVR-C1',
        type: '回归',
        metrics: { r2: 0.890, featureOverlap: 0.0, repeat: 53.4 },
        selected: false
    },
    {
        name: '随机森林-通用',
        type: '回归',
        metrics: { r2: 0.850, featureOverlap: 0.0, repeat: 51.0 },
        selected: false
    }
])

// ---------------------- ECharts 渲染 ----------------------
const radarChart = ref(null)
const barChart = ref(null)
const scatterChart = ref(null)

// 渲染雷达图
const renderRadar = (dom, data) => {
    if (!dom) return
    const chart = echarts.init(dom)
    chart.setOption({
        title: { text: '数据画像与分簇匹配', left: 'center', textStyle: { fontSize: 14 } },
        radar: {
            indicator: data.indicator,
            radius: '60%',
            center: ['50%', '50%'],
            axisLine: { lineStyle: { color: '#999' } },
            splitLine: { show: false },
            splitArea: { show: false }
        },
        series: [
            {
                name: '数据对比',
                type: 'radar',
                data: data.data,
                label: { show: true, color: '#333' },
                areaStyle: { color: 'rgba(102, 153, 255, 0.2)' },
                lineStyle: { color: '#6699ff', width: 2 }
            }
        ]
    })
    return chart // 返回图表实例，用于Resize
}

// 渲染柱状图
const renderBar = (dom, data) => {
    if (!dom) return
    const chart = echarts.init(dom)
    chart.setOption({
        title: { text: '分簇匹配度', left: 'center', textStyle: { fontSize: 14 } },
        xAxis: { type: 'category', data: data.categories, axisLabel: { color: '#666' } },
        yAxis: { type: 'value', axisLabel: { color: '#666' } },
        series: [
            {
                name: data.series[0].name,
                type: 'bar',
                data: data.series[0].data,
                itemStyle: { color: data.series[0].color || '#41b883' },
                label: { show: true, position: 'top', color: '#333' }
            }
        ],
        grid: { left: '10%', right: '10%', bottom: '15%' }
    })
    return chart // 返回图表实例，用于Resize
}

// 渲染散点图
const renderScatter = (dom, data) => {
    if (!dom) return
    const chart = echarts.init(dom)
    const series = data.datasets.map(item => ({
        name: item.name,
        type: 'scatter',
        data: item.data,
        itemStyle: { color: item.color },
        label: { show: false }
    }))
    chart.setOption({
        title: { text: '聚类在已有分簇空间中的位置', left: 'center', textStyle: { fontSize: 14 } },
        xAxis: { type: 'value', axisLabel: { color: '#666' } },
        yAxis: { type: 'value', axisLabel: { color: '#666' } },
        series,
        grid: { left: '10%', right: '10%', bottom: '15%' }
    })
    return chart // 返回图表实例，用于Resize
}

// 跳转至 DataDrivePredict 页面
const goBackToDataDrivePredict = () => {
    // 从当前路由继承参数（如 tabId、well 等，保持跳转前后参数一致）
    const tabId = route.params.tabId || ''
    const well = route.query.well || ''

    router.push({
        name: 'DataDrivePredict', // 路由配置中定义的名称
        params: { tabId },        // 传递 tabId 参数
        query: { well }           // 传递 well 参数（如果有其他参数也需同步传递）
    })
}

// 跳转至模型预测分析页面
const goToPredictAnalytics = () => {
    // 继承当前路由的参数（保证跳转后状态一致）
    const tabId = route.params.tabId || ''
    const well = route.query.well || ''

    router.push({
        name: 'DataDrivePredictAnalytics', // 路由配置中定义的名称
        params: { tabId },                // 传递 tabId 参数
        query: { well }                   // 传递 well 参数
    })
}

onMounted(() => {
    nextTick(() => { // 确保DOM完全渲染后初始化图表
        const radarInstance = renderRadar(radarChart.value, radarData)
        const barInstance = renderBar(barChart.value, barData)
        const scatterInstance = renderScatter(scatterChart.value, scatterData)

        // 监听窗口Resize，更新图表尺寸
        window.addEventListener('resize', () => {
            radarInstance?.resize()
            barInstance?.resize()
            scatterInstance?.resize()
        })
    })
})
</script>

<style lang="scss" scoped>
.geology-configurator {
    width: 100%;
    height: calc(100vh - 60px);
    /* 适配顶部导航高度 */
    min-height: 600px;
    padding: 20px;
    box-sizing: border-box;
    background-color: #f5f7fa;
    overflow: hidden;
}

.config-panel.full-width-panel {
    width: 100%;
    height: 100%;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

.header-bar {
    display: flex;
    align-items: center;
    padding: 14px 20px;
    border-bottom: 2px solid #e6e9ed;
    background-color: #f8fafc;
}

.header-icon {
    color: #1677ff;
    font-size: 20px;
    margin-right: 10px;
    background-color: #e6f3ff;
    padding: 6px;
    border-radius: 6px;
}

.main-title {
    font-size: 18px;
    font-weight: 600;
    color: #2c3e50;
    margin: 0;
}

.content-scroll {
    flex: 1;
    overflow-y: auto;
    /* 高度不足时显示滚动条 */
    padding: 20px;
    box-sizing: border-box;
}

.section-row {
    margin-bottom: 20px;
}

.chart-card,
.match-card {
    height: 400px;
    /* 固定图表高度，保证布局稳定 */
    display: flex;
    flex-direction: column;
}

/* 关键修复：确保图表容器有明确尺寸 */
.chart-container {
    flex: 1;
    width: 100%;
    /* 宽度填满父容器 */
    min-height: 300px;
    /* 最小高度，避免为0 */
}

.match-content {
    flex: 1;
    padding: 16px;
    overflow-y: auto;
    /* 内容过多时内部滚动 */
}

.match-desc {
    font-size: 14px;
    color: #666;
    line-height: 1.6;
    margin-bottom: 10px;
}

.well-list {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
}

.well-list span {
    background: #f8fafc;
    padding: 6px 10px;
    border-radius: 4px;
    font-size: 13px;
    color: #475569;
}

.model-card {
    margin-bottom: 20px;
}

.recommended-model {
    border: 2px solid #a0d995;
    /* 突出系统推荐 */
}

.model-info {
    padding: 16px;
}

.model-name {
    font-size: 16px;
    font-weight: 500;
    margin-bottom: 8px;
}

.model-metrics {
    font-size: 14px;
    color: #666;
    line-height: 1.6;
}

.other-models .model-item {
    padding: 16px;
    border-bottom: 1px solid #eee;
}

.other-models .model-item:last-child {
    border-bottom: none;
}

.button-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px;
    background: #f8fafc;
    border-top: 2px solid #e6e9ed;
}

/* 响应式适配（小屏幕下图表堆叠） */
@media (max-width: 768px) {

    /* 关键修复：覆盖列宽，模拟 span=24 */
    .el-col {
        width: 100% !important;
        /* 宽度占满父容器 */
        flex: 0 0 100% !important;
        /* 覆盖 Flex 布局的伸缩规则 */
        max-width: 100% !important;
        /* 限制最大宽度 */
    }

    .chart-card,
    .match-card {
        height: 300px;
        /* 缩小图表高度 */
    }
}
</style>
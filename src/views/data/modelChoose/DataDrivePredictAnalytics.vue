<template>
    <div class="geology-configurator">
        <div class="config-panel full-width-panel">
            <!-- 顶部标题栏 -->
            <div class="header-bar">
                <el-icon class="header-icon">
                    <Position />
                </el-icon>
                <h2 class="main-title">模型预测分析</h2>
            </div>

            <!-- 滚动内容区（高度不够时出现滚动条） -->
            <div class="content-scroll">
                <!-- 1. 成功提示 -->
                <div class="success-alert">
                    <i class="el-icon-success" style="color: #67c23a; margin-right: 6px;"></i>
                    预测完成！您可以在下方查看详细结果，并导出或保存本次任务。
                </div>

                <!-- 2. 模型名称 -->
                <div class="model-name">随机森林-C1</div>

                <!-- 3. 预测结果表格 -->
                <el-table :data="tableData" border style="width: 100%; margin-top: 16px;"
                    :header-cell-style="{ background: '#f8fafc', color: '#666' }">
                    <el-table-column prop="wellName" label="井名" align="left" />
                    <el-table-column prop="capacity" label="预测产能" align="right" />
                </el-table>

                <!-- 4. 底部操作按钮 -->
                <div class="button-group">
                    <el-button type="default" icon="el-icon-arrow-left" @click="goBackToModelRecommend">
                        重新选择模型
                    </el-button>
                    <div class="right-buttons">
                        <el-button type="success" icon="el-icon-download">
                            导出Excel
                        </el-button>
                        <el-button type="primary" icon="el-icon-save" style="margin-left: 10px;">
                            保存任务
                        </el-button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'  // 导入路由工具
import { Position } from '@element-plus/icons-vue'

// 路由实例
const router = useRouter()
const route = useRoute()

// 模拟预测结果数据
const tableData = ref([
    { wellName: 'LT28-1-2', capacity: '877.57 m³/d' },
    { wellName: 'DF13-2-A3-H1Ⅱb上', capacity: '22.66 m³/d' },
    { wellName: 'DF13-2-B3-H1Ⅰa+H1Ⅱb下', capacity: '1337.42 m³/d' },
    { wellName: 'DF13-2-B5-H1Ⅰa+H1Ⅱb下', capacity: '1541.71 m³/d' },
    { wellName: 'DF13-2-B8-H1Ⅰa+H1Ⅱb上+H1Ⅱb下', capacity: '414.25 m³/d' },
    { wellName: 'DF13-2-B9-H1Ⅰa+H1Ⅱb上+H1Ⅱb下', capacity: '2124.88 m³/d' },
    { wellName: 'DF13-2-B10-H1Ⅰa+H1Ⅱb上', capacity: '1068.54 m³/d' },
    { wellName: 'DF13-2-B12-H1Ⅰa', capacity: '1567.22 m³/d' },
    { wellName: 'DF13-2-B13-H1Ⅰa', capacity: '977.49 m³/d' },
    { wellName: 'DF13-2-B16S1-H1Ⅰa+H1Ⅱb上+H1Ⅱb下', capacity: '176.67 m³/d' },
    { wellName: 'DF13-2-B18-H1Ⅰa+H1Ⅱb上', capacity: '2670.25 m³/d' }
])

// 跳转至模型推荐页（DataPredictModelRecommend.vue）
const goBackToModelRecommend = () => {
    // 继承当前路由的参数（保证返回后状态一致）
    const tabId = route.params.tabId || ''
    const well = route.query.well || ''

    router.push({
        name: 'DataPredictModelRecommend',  // 路由配置中定义的模型推荐页名称
        params: { tabId },                  // 传递tabId参数
        query: { well }                     // 传递well参数
    })
}
</script>

<style lang="scss" scoped>
/* 基础布局样式（与模型推荐页保持一致） */
.geology-configurator {
    width: 100%;
    height: calc(100vh - 60px);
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

/* 自定义内容样式 */
.success-alert {
    background-color: #f0f9eb;
    color: #67c23a;
    padding: 10px 16px;
    border-radius: 4px;
    font-size: 14px;
    display: flex;
    align-items: center;
}

.model-name {
    font-size: 16px;
    color: #409eff;
    text-decoration: underline;
    margin-top: 16px;
    cursor: pointer;
}

.el-table {
    --el-table-row-hover-bg-color: #f8fafc;
}

.button-group {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 20px;
}

.right-buttons {
    display: flex;
}

/* 响应式适配 */
@media (max-width: 768px) {
    .el-col {
        width: 100% !important;
        flex: 0 0 100% !important;
        max-width: 100% !important;
    }
}
</style>
<template>
    <div class="config-panel right-panel">
        <section class="config-section">
            <!-- 拟压力计算模块 -->
            <h3 class="section-title">拟压力计算</h3>
            <div class="pressure-header">
                <el-button type="primary" size="small" class="import-btn">导入</el-button>
                <h4 class="sub-title">压力-粘度-偏差因子表</h4>
            </div>

            <!-- 压力-粘度-偏差因子表 展示区域 -->
            <div class="data-preview-box">
                <el-table :data="simulatedData" border height="100%" style="width: 100%" stripe>
                    <el-table-column prop="pressure" label="压力 (MPa)" width="120" align="center" />
                    <el-table-column prop="viscosity" label="粘度 (cp)" width="120" align="center" />
                    <el-table-column prop="zFactor" label="偏差因子" align="center" />
                </el-table>
            </div>

            <!-- 底部按钮组 -->
            <div class="action-buttons">
                <el-button type="success">应用配置</el-button>
                <el-button>重置</el-button>
                <el-button type="primary">保存</el-button>
            </div>

        </section>
    </div>
</template>

<script setup>
import { reactive } from 'vue'
// 基础响应式逻辑
const initData = reactive({
    pressureRange: { min: 0, max: 100 },
    tempRange: { min: 0, max: 250 }
})

// 模拟数据
const simulatedData = reactive(Array.from({ length: 10 }, (_, i) => ({
    pressure: (i * 10).toFixed(1),
    viscosity: (0.5 + Math.random() * 1).toFixed(3),
    zFactor: (0.85 + Math.sin(i * 0.5) * 0.15).toFixed(3)
})))
</script>

<style lang="scss" scoped>
.placeholder {
    height: calc(100% - 40px);
    display: flex;
    align-items: center;
    justify-content: center;
}

.pressure-header {
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    margin-bottom: 15px;

    .sub-title {
        color: #606266;
        font-size: 14px;
        margin: 0 auto;
    }

    .import-btn {
        position: absolute;
        right: 15px;
    }
}

.data-preview-box {
    height: 200px;
    background: #f8f9fa;
    border: 1px solid #ebeef5;
    border-radius: 4px;
    margin-bottom: 20px;
    padding: 15px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.action-buttons {
    display: flex;
    gap: 15px;
    margin-bottom: 25px;

    .el-button {
        flex: 1;
    }
}



.data-preview-box {
    height: 400px;
    padding: 10px;
    background: #f8f9fa;
    border: 1px solid #ebeef5;
    border-radius: 4px;

    :deep(.el-table) {
        height: calc(100% - 20px);

        th {
            background: #f5f7fa;
            color: #606266;
        }
    }
}
</style>
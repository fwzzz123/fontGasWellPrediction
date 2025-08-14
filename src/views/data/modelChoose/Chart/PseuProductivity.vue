<template>
    <section class="config-section">
        <h3 class="section-title">拟压力产能计算</h3>

        <!-- 参数导入行 -->
        <div class="param-rows">
            <div v-for="param in params" :key="param" class="param-row">
                <el-button type="primary" size="small" class="import-btn">导入</el-button>
                <span class="param-name">{{ param }}</span>
            </div>
        </div>

        <!-- 底部按钮组 -->
        <div class="action-buttons">
            <el-button type="success">应用配置</el-button>
            <el-button>重置</el-button>
            <el-button type="primary">保存</el-button>
        </div>
    </section>
</template>

<script setup>
const params = [
    '拟压力',
    '渗透率',
    '有效层厚'
]
</script>

<style lang="scss" scoped>
/* 保持原有面板样式 */
// height: 100%;
// padding: 15px;
// box-sizing: border-box;

.section-title {
    color: #2c3e50;
    font-size: 16px;
    margin-bottom: 16px;
    padding-bottom: 8px;
    border-bottom: 1px solid #eee;
}

.param-rows {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.param-row {
    display: flex;
    align-items: center;
    padding: 10px 15px;
    background: #f8f9fa;
    border: 1px solid #ebeef5;
    border-radius: 4px;
    margin-bottom: 8px;
    transition: all 0.3s;

    .import-btn {
        margin-right: 25px;
        width: 80px;
        letter-spacing: 1px;
    }

    .param-name {
        color: #909399;
        font-size: 14px;
        font-family: 'Microsoft YaHei';
        flex-grow: 1;
    }

    &:hover {
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
        transform: translateY(-2px);
    }
}

.action-buttons {
    display: flex;
    gap: 15px;
    margin-top: 20px;
    margin-bottom: 25px;

    .el-button {
        flex: 1;
    }
}
</style>
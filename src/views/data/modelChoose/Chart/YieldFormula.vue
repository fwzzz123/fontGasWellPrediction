<template>
    <div class="panel-content">
        <!-- 标题部分 -->
        <div class="pressure-header">
            <h3 class="section-title">产能计算</h3>
        </div>

        <!-- 参数导入行 -->
        <div class="param-rows">
            <div v-for="param in params" :key="param" class="param-row">
                <el-button type="primary" size="small" class="import-btn">导入</el-button>
                <span class="param-name">{{ param }}</span>
            </div>
        </div>

        <div class="action-buttons">
            <el-button type="success">应用配置</el-button>
            <el-button>重置</el-button>
            <el-button type="primary">保存</el-button>
        </div>
    </div>
</template>

<script setup>
const params = [
    '压力',
    '粘度',
    '渗透率',
    '井径',
    '含气饱和度',
    '压缩系数',
    '有效层厚'
]
</script>

<style lang="scss" scoped>
.panel-content {
    height: calc(100% - 20px);
    background: white;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
    padding: 10px;
}


.pressure-header {
    margin-bottom: 20px;

    .section-title {
        color: #2c3e50;
        font-size: 16px;
        margin: 0;
        padding-bottom: 8px;
        border-bottom: 1px solid #eee;
    }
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
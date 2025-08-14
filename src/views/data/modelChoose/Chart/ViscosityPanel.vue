<template>
    <div class="config-panel right-panel">
        <section class="config-section">
            <h3 class="section-title">粘度换算图</h3>
            <el-form label-width="100px" label-position="right">
                <!-- 矿化度输入 -->
                <el-form-item label="矿化度(ppm)">
                    <div class="salinity-range">
                        <el-input-number :model-value="localSalinity.min"
                            @update:model-value="updateSalinity('min', $event)" :min="0" :max="localSalinity.max"
                            controls-position="right" placeholder="最小值" />
                        <span class="range-separator">-</span>
                        <el-input-number :model-value="localSalinity.max"
                            @update:model-value="updateSalinity('max', $event)" :min="localSalinity.min" :max="100000"
                            controls-position="right" placeholder="最大值" />
                    </div>

                    <el-form-item label="矿化度间隔" class="mt-2">
                        <el-input-number :model-value="localInterval"
                            @update:model-value="$emit('update:salinityInterval', $event)" :min="1" :max="100000"
                            controls-position="right" class="full-width-input" />
                    </el-form-item>
                </el-form-item>

                <!-- 温度范围 -->
                <el-form-item label="温度范围(℃)">
                    <div class="temperature-range">
                        <el-input-number :model-value="localTemperature.min"
                            @update:model-value="updateTemperature('min', $event)" :min="-50"
                            :max="localTemperature.max" controls-position="right" placeholder="最低温" />
                        <span class="range-separator">-</span>
                        <el-input-number :model-value="localTemperature.max"
                            @update:model-value="updateTemperature('max', $event)" :min="localTemperature.min"
                            :max="250" controls-position="right" placeholder="最高温" />
                    </div>
                    <el-form-item label="温度间隔" class="mt-2">
                        <el-input-number :model-value="localTemperature.value"
                            @update:model-value="updateTemperature('value', $event)" :min="localTemperature.min"
                            :max="localTemperature.max" controls-position="right" class="full-width-input" />
                    </el-form-item>
                </el-form-item>

                <el-form-item class="generate-button">
                    <el-button type="primary" @click="generateViscosityChart" class="full-width-button">
                        生成粘度换算图
                    </el-button>
                </el-form-item>
            </el-form>
        </section>
    </div>
</template>

<script setup>
import { ref, reactive, watchEffect } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'

const router = useRouter()
const props = defineProps({
    salinity: {
        type: Object,
        default: () => ({ min: 0, max: 10000 })
    },
    temperatureRange: {
        type: Object,
        default: () => ({ min: -50, max: 250, value: 20 })
    },
    salinityInterval: {
        type: Number,
        default: 1000
    }
})

const emit = defineEmits([
    'update:salinity',
    'update:temperatureRange',
    'update:salinityInterval'
])

// 创建本地响应式副本
const localSalinity = reactive({ ...props.salinity })
const localTemperature = reactive({ ...props.temperatureRange })
const localInterval = ref(props.salinityInterval)

// 同步父级props更新
watchEffect(() => {
    Object.assign(localSalinity, props.salinity)
    Object.assign(localTemperature, props.temperatureRange)
    localInterval.value = props.salinityInterval
})

// 更新方法
const updateSalinity = (key, value) => {
    localSalinity[key] = value
    emit('update:salinity', { ...localSalinity })
}

const updateTemperature = (key, value) => {
    localTemperature[key] = value
    emit('update:temperatureRange', { ...localTemperature })
}

const generateViscosityChart = () => {
    // 保持原有生成逻辑
    router.push({
        name: 'Chart',
        query: {
            salinityMin: localSalinity.min,
            salinityMax: localSalinity.max,
            tempMin: localTemperature.min,
            tempMax: localTemperature.max,
            salinityInterval: localInterval.value,
            tempInterval: localTemperature.value
        }
    })
}
</script>

<style lang="scss" scoped>
.config-panel.right-panel {
    height: 100%;
    padding: 5px;
    background: #fff;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    border-radius: 8px;

    .section-title {
        font-size: 18px;
        color: #2c3e50;
        margin-bottom: 20px;
    }

    .salinity-range,
    .temperature-range {
        display: flex;
        align-items: center;
        gap: 10px;

        .range-separator {
            color: #606266;
        }
    }

    .full-width-input {
        width: 100%;
    }

    .generate-button {
        margin-top: 30px;

        .full-width-button {
            width: 100%;
        }
    }

    .mt-2 {
        margin-top: 10px;
    }
}
</style>
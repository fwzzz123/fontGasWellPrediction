<template>
    <el-dialog 
    :title="title" 
    v-if="visible"  
    width="600px" 
    :close-on-click-modal="false" 
    :close-on-press-escape="!loading"
    @close="handleDialogClose" 
    @update:visible=" $emit('update:visible', $event)"> 
      <el-form 
        ref="formRef" 
        :model="formData" 
        :rules="rules" 
        label-width="140px" 
        label-position="right"
        class="reservoir-form"
        :disabled="loading">
        <!-- 表单内容 -->
        <el-form-item label="气藏名称" prop="reservoirName">
          <el-input v-model="formData.reservoirName" placeholder="如：青龙台气藏" clearable />
        </el-form-item>
  
        <el-form-item label="地理位置" prop="location">
          <el-input v-model="formData.location" placeholder="如：四川省达州市" clearable />
        </el-form-item>
  
        <el-form-item label="地层类型" prop="formationType">
          <el-input v-model="formData.formationType" placeholder="如：砂岩储层" clearable />
        </el-form-item>
  
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="深度(m)" prop="depth">
              <el-input-number 
                v-model="formData.depth" 
                :min="0" 
                :step="100" 
                :precision="2"
                controls-position="right" 
                style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="孔隙度" prop="porosity">
              <el-input-number 
                v-model="formData.porosity" 
                :min="0" 
                :max="1" 
                :step="0.01" 
                :precision="4"
                controls-position="right" 
                style="width: 100%"
                :formatter="value => `${(value * 100).toFixed(2)}%`"/>
            </el-form-item>
          </el-col>
        </el-row>
  
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="渗透率(mD)" prop="permeability">
              <el-input-number 
                v-model="formData.permeability" 
                :min="0" 
                :step="0.1" 
                :precision="3"
                controls-position="right" 
                style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="储层压力(psi)" prop="reservoirPressure">
              <el-input-number 
                v-model="formData.reservoirPressure" 
                :min="0" 
                :step="100"
                controls-position="right" 
                style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
  
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="原油粘度(cP)" prop="oilViscosity">
              <el-input-number 
                v-model="formData.oilViscosity" 
                :min="0" 
                :step="0.1" 
                :precision="2"
                controls-position="right" 
                style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="地质储量(STB)" prop="initialOilInPlace">
              <el-input-number 
                v-model="formData.initialOilInPlace" 
                :min="0" 
                :step="10000"
                controls-position="right" 
                style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
  
        <el-form-item label="备注信息" prop="remarks">
          <el-input 
            v-model="formData.remarks" 
            type="textarea" 
            :rows="3" 
            placeholder="可填写其他需要说明的信息"
            maxlength="200" 
            show-word-limit />
        </el-form-item>
      </el-form>
  
      <template #footer>
        <el-button @click="handleCancel" :disabled="loading">取消</el-button>
        <el-button type="primary" @click="handleSubmit" >确认提交</el-button>
      </template>
    </el-dialog>
  </template>
  
  <script>
  import axios from 'axios'
  
  export default {
    name: 'ReservoirImport',
    props: {
      visible: {
        type: Boolean,
        default: false
      },
      title: {
        type: String,
        default: '导入气藏参数'
      },
      formValues: {
        type: Object,
        default: () => ({})
      }
    },
    emits: ['update:visible', 'submit', 'cancel'],
    data() {
      return {
        loading: false,
        formData: this.defaultFormData(),
        rules: {
          reservoirName: [
            { required: true, message: '请输入气藏名称', trigger: 'blur' },
            { max: 50, message: '长度不超过50个字符', trigger: 'blur' }
          ],
          location: [
            { required: true, message: '请输入地理位置', trigger: 'blur' }
          ],
          depth: [
            { type: 'number', min: 0, message: '深度必须大于0', trigger: 'blur' }
          ],
          porosity: [
            { 
              type: 'number', 
              min: 0, 
              max: 1, 
              message: '请输入0-1之间的值（如：0.15表示15%）', 
              trigger: 'blur' 
            }
          ],
          permeability: [
            { 
              type: 'number', 
              min: 0, 
              message: '渗透率必须大于0', 
              trigger: 'blur' 
            }
          ],
          reservoirPressure: [
            { 
              type: 'number', 
              min: 0, 
              message: '压力值不能为负', 
              trigger: 'blur' 
            }
          ],
          oilViscosity: [
            { 
              type: 'number', 
              min: 0, 
              message: '粘度值不能为负', 
              trigger: 'blur' 
            }
          ],
          initialOilInPlace: [
            { 
              type: 'number', 
              min: 0, 
              message: '地质储量不能为负', 
              trigger: 'blur' 
            }
          ]
        }
      }
    },
    watch: {
      formValues: {
        deep: true,
        handler(val) {
          this.formData = val ? { ...this.defaultFormData(), ...val } : this.defaultFormData()
        }
      }
    },
    methods: {
      defaultFormData() {
        return {
          reservoirName: '',
          location: '',
          formationType: '',
          depth: 0,
          porosity: 0,
          permeability: 0,
          reservoirPressure: 0,
          oilViscosity: 0,
          initialOilInPlace: 0,
          remarks: ''
        }
      },
      async handleSubmit() {
        try {
          const valid = await this.$refs.formRef.validate()
          if (!valid) return
          
          this.loading = true
          
          // 处理数据精度
          const payload = {
            ...this.formData,
            porosity: Number(this.formData.porosity.toFixed(4)),
            permeability: Number(this.formData.permeability.toFixed(3)),
            oilViscosity: Number(this.formData.oilViscosity.toFixed(2))
          }
  
          const response = await axios.post('/api/reservoir/import', payload, {
            headers: {
              'Content-Type': 'application/json'
            }
          })
  
          if (response.data.code === 200) {
            this.$message.success('气藏参数提交成功')
            this.$emit('submit', payload)
            this.closeDialog()
          } else {
            throw new Error(response.data.message || '提交失败')
          }
        } catch (error) {
          console.error('API Error:', error)
          this.$message.error(`提交失败: ${error.response?.data?.message || error.message}`)
        } finally {
          this.loading = false
        }
      },
      handleCancel() {
        this.$emit('cancel')
        this.closeDialog()
      },
      handleClosed() {
        this.$refs.formRef.resetFields()
        this.formData = this.defaultFormData()
      },
      closeDialog() {
        this.$emit('update:visible', false)
      }
    }
  }
  </script>
  
  <style scoped>
  .reservoir-form {
    padding: 0 20px;
  }
  
  .el-input-number {
    width: 100%;
  }
  
  :deep(.el-input-number__decrease),
  :deep(.el-input-number__increase) {
    background-color: #f5f7fa;
    color: #606266;
  }
  
  @media (max-width: 768px) {
    .el-dialog {
      width: 95% !important;
    }
    
    .reservoir-form {
      padding: 0;
    }
    
    .el-col {
      margin-bottom: 10px;
    }
    
    :deep(.el-form-item__label) {
      width: 120px !important;
    }
    
    :deep(.el-form-item__content) {
      margin-left: 120px !important;
    }
  }
  </style>
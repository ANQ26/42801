<template>
  <div class="configs-page">
    <div class="page-header">
      <h1 class="page-title">系统配置</h1>
    </div>
    
    <div class="configs-list" v-loading="loading">
      <div 
        v-for="(value, key) in configs" 
        :key="key"
        class="config-item card p-20"
      >
        <div class="config-header">
          <h3 class="config-key">{{ key }}</h3>
          <el-button type="primary" text size="small" @click="openEditDialog(key, value)">
            <el-icon><Edit /></el-icon>
            编辑
          </el-button>
        </div>
        <p class="config-description" v-if="value.description">
          {{ value.description }}
        </p>
        <p class="config-value">
          <span class="label">当前值: </span>
          <el-tag :type="getValueType(value.value)" size="small">
            {{ formatValue(value.value) }}
          </el-tag>
        </p>
      </div>
      
      <el-empty 
        v-if="Object.keys(configs).length === 0 && !loading" 
        description="暂无配置数据"
        class="empty-state"
      />
    </div>
    
    <el-dialog
      v-model="dialogVisible"
      title="编辑配置"
      width="400px"
    >
      <el-form label-width="100px">
        <el-form-item label="配置项">
          <el-input :value="currentKey" disabled />
        </el-form-item>
        <el-form-item label="配置值">
          <el-input
            v-model="configForm.value"
            :placeholder="'请输入配置值'"
            clearable
          />
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            :value="currentConfig?.description"
            type="textarea"
            :rows="2"
            disabled
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitConfig">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import * as adminApi from '@/api/admin'

const loading = ref(false)
const submitting = ref(false)
const configs = ref({})
const dialogVisible = ref(false)
const currentKey = ref('')
const currentConfig = ref(null)

const configForm = reactive({
  value: ''
})

const getValueType = (value) => {
  if (value === 'true' || value === 'false') {
    return value === 'true' ? 'success' : 'info'
  }
  if (!isNaN(Number(value))) {
    return 'warning'
  }
  return ''
}

const formatValue = (value) => {
  if (value === 'true') return '开启'
  if (value === 'false') return '关闭'
  return value
}

const fetchConfigs = async () => {
  loading.value = true
  try {
    const res = await adminApi.getSystemConfigs()
    if (res.success) {
      configs.value = res.data
    }
  } catch (error) {
    console.error('获取配置失败:', error)
  } finally {
    loading.value = false
  }
}

const openEditDialog = (key, config) => {
  currentKey.value = key
  currentConfig.value = config
  configForm.value = config.value || ''
  dialogVisible.value = true
}

const submitConfig = async () => {
  submitting.value = true
  try {
    await adminApi.updateSystemConfig(currentKey.value, configForm.value)
    ElMessage.success('配置更新成功')
    dialogVisible.value = false
    fetchConfigs()
  } catch (error) {
    console.error('更新配置失败:', error)
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  fetchConfigs()
})
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.page-header {
  margin-bottom: 20px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: $text-primary;
}

.configs-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 20px;
}

.config-item {
  transition: box-shadow 0.3s;
  
  &:hover {
    box-shadow: $shadow-dark;
  }
}

.config-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.config-key {
  font-size: 16px;
  font-weight: 600;
  color: $text-primary;
  font-family: monospace;
}

.config-description {
  font-size: 13px;
  color: $text-secondary;
  margin-bottom: 12px;
}

.config-value {
  .label {
    color: $text-secondary;
  }
}

.empty-state {
  grid-column: 1 / -1;
  padding: 60px 0;
  text-align: center;
}

@media (max-width: 768px) {
  .configs-list {
    grid-template-columns: 1fr;
  }
}
</style>

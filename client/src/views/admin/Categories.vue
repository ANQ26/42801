<template>
  <div class="categories-page">
    <div class="page-header flex-between">
      <h1 class="page-title">分类管理</h1>
      <el-button type="primary" @click="openCreateDialog">
        <el-icon><Plus /></el-icon>
        添加分类
      </el-button>
    </div>
    
    <div class="categories-grid">
      <div 
        v-for="category in categories" 
        :key="category.id" 
        class="category-card card p-20"
      >
        <div class="category-header">
          <h3 class="category-name">{{ category.name }}</h3>
          <div class="category-actions">
            <el-button type="primary" text size="small" @click="openEditDialog(category)">
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
            <el-button type="danger" text size="small" @click="handleDelete(category)">
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
          </div>
        </div>
        <p class="category-description" v-if="category.description">
          {{ category.description }}
        </p>
        <p class="category-sort">排序: {{ category.sort_order || 0 }}</p>
      </div>
      
      <el-empty 
        v-if="categories.length === 0 && !loading" 
        description="暂无分类数据"
        class="empty-state"
      />
    </div>
    
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑分类' : '添加分类'"
      width="400px"
    >
      <el-form
        ref="categoryFormRef"
        :model="categoryForm"
        :rules="categoryRules"
        label-width="80px"
      >
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="categoryForm.name" placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="categoryForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入分类描述（选填）"
          />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="categoryForm.sort_order" :min="0" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitCategory">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as adminApi from '@/api/admin'
import * as movieApi from '@/api/movie'

const loading = ref(false)
const submitting = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const categories = ref([])
const categoryFormRef = ref(null)

const categoryForm = reactive({
  id: null,
  name: '',
  description: '',
  sort_order: 0
})

const categoryRules = {
  name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' }
  ]
}

const fetchCategories = async () => {
  loading.value = true
  try {
    const res = await movieApi.getCategories()
    if (res.success) {
      categories.value = res.data
    }
  } catch (error) {
    console.error('获取分类列表失败:', error)
  } finally {
    loading.value = false
  }
}

const resetCategoryForm = () => {
  categoryForm.id = null
  categoryForm.name = ''
  categoryForm.description = ''
  categoryForm.sort_order = 0
}

const openCreateDialog = () => {
  isEdit.value = false
  resetCategoryForm()
  dialogVisible.value = true
}

const openEditDialog = (category) => {
  isEdit.value = true
  categoryForm.id = category.id
  categoryForm.name = category.name || ''
  categoryForm.description = category.description || ''
  categoryForm.sort_order = category.sort_order || 0
  dialogVisible.value = true
}

const submitCategory = async () => {
  if (!categoryFormRef.value) return
  
  await categoryFormRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true
      try {
        const data = {
          name: categoryForm.name,
          description: categoryForm.description,
          sortOrder: categoryForm.sort_order
        }
        
        if (isEdit.value) {
          await adminApi.updateCategory(categoryForm.id, data)
          ElMessage.success('更新成功')
        } else {
          await adminApi.createCategory(data)
          ElMessage.success('创建成功')
        }
        
        dialogVisible.value = false
        fetchCategories()
      } catch (error) {
        console.error('保存失败:', error)
      } finally {
        submitting.value = false
      }
    }
  })
}

const handleDelete = async (category) => {
  try {
    await ElMessageBox.confirm(`确定要删除分类「${category.name}」吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await adminApi.deleteCategory(category.id)
    ElMessage.success('删除成功')
    fetchCategories()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
    }
  }
}

onMounted(() => {
  fetchCategories()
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

.categories-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.category-card {
  transition: box-shadow 0.3s;
  
  &:hover {
    box-shadow: $shadow-dark;
  }
}

.category-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.category-name {
  font-size: 18px;
  font-weight: 600;
  color: $text-primary;
}

.category-actions {
  display: flex;
  gap: 8px;
}

.category-description {
  font-size: 14px;
  color: $text-secondary;
  margin-bottom: 8px;
  line-height: 1.5;
}

.category-sort {
  font-size: 12px;
  color: $text-placeholder;
}

.empty-state {
  grid-column: 1 / -1;
  padding: 60px 0;
  text-align: center;
}
</style>

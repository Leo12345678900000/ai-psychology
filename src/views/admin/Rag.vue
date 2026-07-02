<template>
  <div class="admin-page">
    <AdminPageHeader title="知识库管理" description="查看 RAG 知识库状态并进行检索测试" />

    <el-card shadow="never">
      <el-tabs v-model="activeTab" class="admin-rag-tabs">
        <el-tab-pane label="知识库状态" name="status">
          <el-row :gutter="16" class="rag-stats">
            <el-col :span="8">
              <el-statistic title="文档数量" :value="ragStatus.document_count || 0" />
            </el-col>
            <el-col :span="8">
              <el-statistic title="向量数量" :value="ragStatus.vector_count || 0" />
            </el-col>
            <el-col :span="8">
              <div class="rag-status-card">
                <div class="rag-status-card__label">运行状态</div>
                <el-tag type="success" size="small">{{ ragStatus.status || '未知' }}</el-tag>
              </div>
            </el-col>
          </el-row>
          <el-alert
            class="rag-mode-alert"
            :title="`当前检索模式：${ragStatus.embedding_model || '未知'}`"
            type="info"
            :closable="false"
            show-icon
          />
          <el-button type="primary" :loading="loadingStatus" @click="loadStatus">刷新状态</el-button>
        </el-tab-pane>

        <el-tab-pane label="检索测试" name="search">
          <div class="rag-search-bar">
            <el-input
              v-model="query"
              placeholder="输入测试查询，如：如何缓解焦虑"
              clearable
              size="default"
              @keyup.enter="doSearch"
            >
              <template #append>
                <el-button :loading="searching" @click="doSearch">检索</el-button>
              </template>
            </el-input>
          </div>

          <el-table :data="searchResults" stripe style="width: 100%; margin-top: 16px">
            <el-table-column label="来源主题" width="160" show-overflow-tooltip>
              <template #default="{ row }">
                {{ getTopic(row) }}
              </template>
            </el-table-column>
            <el-table-column label="相似度" width="82" align="center">
              <template #default="{ row }">
                {{ formatScore(row.score ?? row.similarity ?? row.relevance_score) }}
              </template>
            </el-table-column>
            <el-table-column label="内容" min-width="260" show-overflow-tooltip>
              <template #default="{ row }">
                {{ row.content || row.text || JSON.stringify(row) }}
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="searched && !searchResults.length" description="无检索结果" />
        </el-tab-pane>

        <el-tab-pane label="文档管理" name="docs">
          <el-alert
            title="文档上传需在后端执行 make rag-init 或 init_rag_knowledge.py 初始化知识库"
            type="info"
            :closable="false"
            show-icon
          />
          <el-table :data="docList" stripe style="width: 100%; margin-top: 16px">
            <el-table-column prop="name" label="文档名称" min-width="180" />
            <el-table-column prop="type" label="类型" width="84" />
            <el-table-column prop="status" label="状态" width="84" />
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getRagStatus, searchRag } from '@/api'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import type { RagSearchResult, RagStatus } from '@/types'

const activeTab = ref('status')
const ragStatus = ref<RagStatus>({})
const loadingStatus = ref(false)
const query = ref('')
const searching = ref(false)
const searched = ref(false)
const searchResults = ref<RagSearchResult[]>([])

const docList = ref([
  { name: '心理健康基础知识', type: 'Markdown', status: '已索引' },
  { name: '焦虑应对指南', type: 'Markdown', status: '已索引' },
  { name: 'CBT 认知行为疗法', type: 'Markdown', status: '已索引' }
])

function formatScore(v?: number): string {
  if (v == null) return '-'
  return v > 1 ? v.toFixed(2) : `${(v * 100).toFixed(1)}%`
}

function getTopic(row: RagSearchResult): string {
  const metadata = row.metadata || {}
  return String(metadata.topic || metadata.source || '内置知识库')
}

async function loadStatus(): Promise<void> {
  loadingStatus.value = true
  try {
    ragStatus.value = await getRagStatus()
    ElMessage.success('状态已更新')
  } catch {
    ElMessage.warning('无法连接后端 RAG 服务，请确认 emotional_chat 已启动')
  } finally {
    loadingStatus.value = false
  }
}

async function doSearch(): Promise<void> {
  if (!query.value.trim()) return
  searching.value = true
  searched.value = true
  try {
    const res = await searchRag(query.value.trim())
    if (Array.isArray(res)) {
      searchResults.value = res
    } else if (res && typeof res === 'object' && 'data' in res) {
      searchResults.value = (res.data as RagSearchResult[]) || []
    } else {
      searchResults.value = []
    }
  } catch {
    searchResults.value = []
    ElMessage.error('检索失败')
  } finally {
    searching.value = false
  }
}

onMounted(loadStatus)
</script>

<style scoped lang="less">
.rag-stats {
  margin-bottom: 16px;
}

.rag-mode-alert {
  margin-bottom: 0.75rem;
}

:deep(.el-tabs__header) {
  margin-bottom: 0.6rem;
}

:deep(.el-tabs__item) {
  height: 1.8rem;
  padding: 0 0.7rem;
  font-size: 0.76rem;
  line-height: 1.8rem;
}

:deep(.el-tabs__nav-wrap::after) {
  height: 1px;
}

:deep(.el-statistic__head) {
  font-size: 12px;
}

:deep(.el-statistic__number) {
  font-size: 16px;
}

.rag-search-bar {
  max-width: 480px;
}

.rag-status-card {
  padding: 4px 0;

  &__label {
    color: #909399;
    font-size: 13px;
    margin-bottom: 8px;
  }
}
</style>

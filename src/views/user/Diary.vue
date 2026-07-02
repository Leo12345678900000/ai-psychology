<template>
  <div class="diary-page">
    <van-nav-bar title="情绪日记" left-arrow @click-left="$router.back()" />

    <div class="diary-page__form page-card">
      <div class="diary-page__section-title">今日状态</div>
      <van-field v-model="form.content" type="textarea" rows="3" autosize placeholder="今天发生了什么？你有什么感受？" />
      <van-cell title="当前情绪" :value="form.mood" is-link @click="showMood = true" />
      <div class="diary-page__slider">
        <div>心情评分：{{ form.moodScore }}/10</div>
        <van-slider v-model="form.moodScore" :min="1" :max="10" />
      </div>
      <div class="diary-page__slider">
        <div>压力评分：{{ form.stressScore }}/10</div>
        <van-slider v-model="form.stressScore" :min="1" :max="10" active-color="#f59e0b" />
      </div>
      <van-field v-model.number="form.sleepHours" type="number" label="睡眠" placeholder="昨晚睡眠小时数" />
      <van-field v-model="triggerText" label="触发因素" placeholder="如 工作, 学习, 人际" />
      <van-button block round type="primary" @click="submit">保存日记</van-button>
    </div>

    <div class="diary-page__history page-card">
      <div class="diary-page__section-title">最近记录</div>
      <div v-if="!records.length" class="diary-page__empty">暂无日记，记录一次今日心情吧。</div>
      <div v-for="item in records" :key="item.id" class="diary-page__item">
        <div class="diary-page__item-head">
          <strong>{{ item.mood }}</strong>
          <span>{{ item.createdAt }}</span>
        </div>
        <div class="diary-page__scores">
          心情 {{ item.moodScore }}/10 · 压力 {{ item.stressScore }}/10
          <span v-if="item.sleepHours"> · 睡眠 {{ item.sleepHours }}h</span>
        </div>
        <p>{{ item.content }}</p>
        <div class="diary-page__suggestion">{{ item.aiSuggestion }}</div>
      </div>
    </div>

    <van-action-sheet v-model:show="showMood" :actions="moodActions" @select="selectMood" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { showToast } from 'vant'
import { useUserStore } from '@/stores/user'
import { useWellnessStore } from '@/stores/wellness'

const userStore = useUserStore()
const wellnessStore = useWellnessStore()
const showMood = ref(false)
const triggerText = ref('')

const form = reactive({
  content: '',
  mood: '平静',
  moodScore: 6,
  stressScore: 4,
  sleepHours: undefined as number | undefined
})

const moodActions = ['开心', '平静', '焦虑', '悲伤', '疲惫', '愤怒'].map(name => ({ name }))
const records = computed(() => wellnessStore.getUserDiaries(userStore.currentUser?.id || '').slice(0, 7))

function selectMood(action: { name: string }): void {
  form.mood = action.name
  showMood.value = false
}

async function submit(): Promise<void> {
  const uid = userStore.currentUser?.id
  if (!uid) return
  if (!form.content.trim()) {
    showToast('请先写一点今日感受')
    return
  }
  await wellnessStore.addDiary({
    userId: uid,
    content: form.content.trim(),
    mood: form.mood,
    moodScore: form.moodScore,
    stressScore: form.stressScore,
    sleepHours: form.sleepHours,
    triggers: triggerText.value.split(/[,，\s]+/).filter(Boolean)
  })
  form.content = ''
  triggerText.value = ''
  showToast('日记已保存')
}

onMounted(() => {
  void wellnessStore.refresh()
})
</script>

<style scoped lang="less">
.diary-page {
  padding-bottom: 16px;

  &__form,
  &__history {
    margin: 12px;
  }

  &__section-title {
    margin-bottom: 10px;
    color: #1e293b;
    font-size: 16px;
    font-weight: 600;
  }

  &__slider {
    padding: 12px 4px;
    color: #64748b;
    font-size: 13px;

    .van-slider {
      margin-top: 10px;
    }
  }

  &__empty {
    color: #94a3b8;
    font-size: 13px;
    text-align: center;
    padding: 18px 0;
  }

  &__item {
    padding: 12px 0;
    border-bottom: 1px solid #f1f5f9;

    &:last-child {
      border-bottom: none;
    }

    p {
      margin: 8px 0;
      color: #334155;
      font-size: 14px;
      line-height: 1.6;
    }
  }

  &__item-head {
    display: flex;
    justify-content: space-between;
    color: #64748b;
    font-size: 12px;

    strong {
      color: #1e293b;
      font-size: 14px;
    }
  }

  &__scores {
    margin-top: 6px;
    color: #94a3b8;
    font-size: 12px;
  }

  &__suggestion {
    border-radius: 10px;
    background: #eef6ff;
    padding: 8px 10px;
    color: #3b82f6;
    font-size: 12px;
    line-height: 1.5;
  }
}
</style>

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { EmotionDiary } from '@/types'
import { formatDateKey, formatTime, genId } from '@/utils/storage'
import { diaryRepository } from '@/db/repositories/localRepository'

function buildSuggestion(diary: Pick<EmotionDiary, 'mood' | 'moodScore' | 'stressScore'>): string {
  if (diary.stressScore >= 8 || diary.moodScore <= 3) {
    return '今天的压力或情绪波动偏高，建议先做 3 分钟呼吸练习，并尽量联系可信任的人聊一聊。'
  }
  if (diary.mood === '焦虑' || diary.stressScore >= 6) {
    return '可以尝试 4-7-8 呼吸法，或写下让你担心的事情，再区分哪些是可控的。'
  }
  if (diary.mood === '疲惫') {
    return '你可能需要恢复精力。今晚可以减少屏幕时间，做一次渐进式肌肉放松。'
  }
  return '继续保持觉察。每天记录一点情绪变化，会帮助你更早发现压力信号。'
}

export const useWellnessStore = defineStore('wellness', () => {
  const diaries = ref<EmotionDiary[]>([])

  const sortedDiaries = computed(() =>
    [...diaries.value].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  )

  async function refresh(): Promise<void> {
    diaries.value = await diaryRepository.list()
  }

  async function addDiary(
    diary: Omit<EmotionDiary, 'id' | 'date' | 'createdAt' | 'aiSuggestion'>
  ): Promise<EmotionDiary> {
    const item: EmotionDiary = {
      ...diary,
      id: genId(),
      date: formatDateKey(),
      createdAt: formatTime(),
      aiSuggestion: buildSuggestion(diary)
    }
    await diaryRepository.add(item)
    await refresh()
    return item
  }

  function getUserDiaries(userId: string): EmotionDiary[] {
    return sortedDiaries.value.filter(d => d.userId === userId)
  }

  void refresh()

  return {
    diaries,
    sortedDiaries,
    refresh,
    addDiary,
    getUserDiaries
  }
})

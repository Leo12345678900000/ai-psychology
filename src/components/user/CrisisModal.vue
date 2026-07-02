<template>
  <van-popup v-model:show="visible" round :close-on-click-overlay="false">
    <div class="crisis-modal">
      <div class="crisis-modal__icon">🆘</div>
      <h3>我们注意到您可能需要帮助</h3>
      <p>您并不孤单。如果您正在经历困难，请立即联系专业人士或拨打求助热线。</p>
      <div class="crisis-modal__hotlines">
        <van-button block type="primary" url="tel:12356">拨打 12356 心理援助热线</van-button>
        <van-button block plain type="danger" url="tel:120">拨打 120 急救电话</van-button>
      </div>
      <van-button block plain @click="visible = false">我知道了，继续对话</van-button>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ show: boolean }>()
const emit = defineEmits<{ 'update:show': [value: boolean] }>()

const visible = computed({
  get: () => props.show,
  set: v => emit('update:show', v)
})
</script>

<style scoped lang="less">
.crisis-modal {
  padding: 24px;
  width: 300px;
  text-align: center;

  &__icon {
    font-size: 48px;
    margin-bottom: 8px;
  }

  h3 {
    margin: 0 0 8px;
    color: #ef4444;
  }

  p {
    font-size: 13px;
    color: #64748b;
    line-height: 1.6;
    margin: 0 0 16px;
  }

  &__hotlines {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 12px;
  }
}
</style>

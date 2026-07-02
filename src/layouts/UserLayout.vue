<template>
  <div class="user-layout">
    <div class="user-layout__content">
      <router-view />
    </div>
    <van-tabbar v-if="showTabbar" route active-color="#6B9DFC" inactive-color="#94a3b8">
      <van-tabbar-item replace to="/user/home" icon="home-o">首页</van-tabbar-item>
      <van-tabbar-item replace to="/user/chat" icon="chat-o">对话</van-tabbar-item>
      <van-tabbar-item replace to="/user/emotion" icon="chart-trending-o">情绪</van-tabbar-item>
      <van-tabbar-item replace to="/user/profile" icon="user-o">我的</van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const showTabbar = computed(() => !!route.meta.tab && !route.meta.fullScreen)
</script>

<style scoped lang="less">
.user-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: linear-gradient(180deg, #eef4ff 0%, var(--user-bg) 220px, #f7f9fc 100%);

  &__content {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding-bottom: env(safe-area-inset-bottom);
  }
}
</style>

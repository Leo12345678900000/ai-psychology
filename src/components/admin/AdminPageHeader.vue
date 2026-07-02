<template>
  <div class="admin-page__header">
    <div>
      <h2 class="admin-page__title">{{ title }}</h2>
      <p v-if="description" class="admin-page__desc">{{ description }}</p>
    </div>
    <div v-if="$slots.extra" class="admin-page__header-extra">
      <slot name="extra" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

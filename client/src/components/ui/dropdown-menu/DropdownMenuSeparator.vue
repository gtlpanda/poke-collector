<script setup lang="ts">
import type { DropdownMenuSeparatorProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { DropdownMenuSeparator } from "reka-ui"
import { cn } from "@/lib/utils"

const props = defineProps<DropdownMenuSeparatorProps & { class?: HTMLAttributes["class"] }>()
</script>

<template>
  <DropdownMenuSeparator
    v-bind="props"
    :class="cn('bg-border -mx-1 my-1 h-px', props.class)"
  />
</template>

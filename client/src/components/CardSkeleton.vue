<script setup lang="ts">
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
</script>

<template>
  <Card class="overflow-hidden border-border/50">
    <CardContent class="p-2">
      <Skeleton class="w-full aspect-[2.5/3.5] rounded" />
    </CardContent>
    <CardFooter class="flex flex-col items-start gap-2 p-3 pt-0">
      <Skeleton class="h-4 w-3/4" />
      <Skeleton class="h-5 w-16 rounded-full" />
    </CardFooter>
  </Card>
</template>

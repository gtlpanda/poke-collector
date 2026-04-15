<script setup lang="ts">
import { ref, computed } from "vue";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { parseCsvToCardIds, type CsvParseResult, type SetEntry } from "@/lib/csv-parser";
import { bulkImportCards, type BulkImportResult } from "@/lib/collection-api";

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{
  "update:open": [value: boolean];
  imported: [result: BulkImportResult];
}>();

type Phase = "select" | "preview" | "results";

const phase = ref<Phase>("select");
const parseResult = ref<CsvParseResult | null>(null);
const importResult = ref<BulkImportResult | null>(null);
const importing = ref(false);
const importError = ref<string | null>(null);
const fileName = ref("");
const sets = ref<SetEntry[]>([]);

// Fetch all sets from the API (cached after first load)
async function ensureSets() {
  if (sets.value.length > 0) return;
  try {
    const res = await fetch("/api/sets", { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      sets.value = (data as any[]).map((s) => ({ name: s.name, id: s.id }));
    }
  } catch {
    // If sets fetch fails, parser will still work for direct card IDs
  }
}

function reset() {
  phase.value = "select";
  parseResult.value = null;
  importResult.value = null;
  importing.value = false;
  importError.value = null;
  fileName.value = "";
}

function close() {
  emit("update:open", false);
  // Reset after animation completes
  setTimeout(reset, 200);
}

async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  fileName.value = file.name;
  await ensureSets();

  const reader = new FileReader();
  reader.onload = () => {
    const text = reader.result as string;
    parseResult.value = parseCsvToCardIds(text, sets.value);
    phase.value = "preview";
  };
  reader.onerror = () => {
    importError.value = "Failed to read file";
  };
  reader.readAsText(file);
}

const MAX_IMPORT = 500;

const overLimit = computed(() => {
  return (parseResult.value?.cardIds.length ?? 0) > MAX_IMPORT;
});

const canImport = computed(() => {
  return parseResult.value
    && parseResult.value.cardIds.length > 0
    && !overLimit.value
    && !importing.value;
});

async function doImport() {
  if (!parseResult.value || parseResult.value.cardIds.length === 0) return;
  importing.value = true;
  importError.value = null;

  try {
    const result = await bulkImportCards(parseResult.value.cardIds);
    importResult.value = result;
    phase.value = "results";
    emit("imported", result);
  } catch (err) {
    importError.value = err instanceof Error ? err.message : "Import failed";
  } finally {
    importing.value = false;
  }
}

const totalProcessed = computed(() => {
  if (!importResult.value) return 0;
  const r = importResult.value;
  return r.added.length + r.upgraded.length + r.skipped.length + r.invalid.length;
});
</script>

<template>
  <Dialog :open="props.open" @update:open="(v) => { if (!v) close(); else emit('update:open', true); }">
    <DialogContent class="max-w-md">
      <DialogTitle class="text-lg font-bold">Import Cards from CSV</DialogTitle>
      <DialogDescription class="text-sm text-muted-foreground">
        Upload a CSV file to bulk-add cards as owned.
      </DialogDescription>

      <!-- Phase 1: File selection -->
      <div v-if="phase === 'select'" class="space-y-4 mt-2">
        <div class="border-2 border-dashed border-border/60 rounded-lg p-6 text-center">
          <label class="cursor-pointer space-y-2 block">
            <div class="text-sm text-muted-foreground">
              Choose a .csv or .txt file
            </div>
            <div class="text-xs text-muted-foreground/60">
              Supports PriceCharting, TCGPlayer, Collectr, and custom CSV formats
            </div>
            <input
              type="file"
              accept=".csv,.txt"
              class="hidden"
              @change="onFileChange"
            />
            <span class="inline-block mt-2 px-4 py-2 text-sm font-medium rounded-lg bg-purple-600 text-white hover:bg-purple-500 transition-colors">
              Choose File
            </span>
          </label>
        </div>
        <p v-if="importError" class="text-sm text-destructive">{{ importError }}</p>
      </div>

      <!-- Phase 2: Preview -->
      <div v-else-if="phase === 'preview' && parseResult" class="space-y-4 mt-2">
        <div class="space-y-2">
          <p class="text-sm">
            <span class="font-medium text-foreground">{{ fileName }}</span>
            <span class="text-muted-foreground"> - {{ parseResult.rowCount }} rows parsed</span>
          </p>
          <p class="text-sm">
            <span class="text-green-400 font-medium">{{ parseResult.cardIds.length }}</span>
            <span class="text-muted-foreground"> card IDs ready to import</span>
          </p>
        </div>

        <!-- Over limit warning -->
        <p v-if="overLimit" class="text-sm text-destructive">
          Maximum {{ MAX_IMPORT }} cards per import. Your file has {{ parseResult.cardIds.length }}.
        </p>

        <!-- No valid cards -->
        <p v-else-if="parseResult.cardIds.length === 0" class="text-sm text-destructive">
          No valid card IDs found. Supported formats: PriceCharting, TCGPlayer, Collectr, or any CSV with card_id or set + number columns.
        </p>

        <!-- Parse errors -->
        <div v-if="parseResult.errors.length > 0" class="space-y-1">
          <p class="text-xs font-semibold text-amber-400">
            {{ parseResult.errors.length }} warning{{ parseResult.errors.length === 1 ? '' : 's' }}
          </p>
          <div class="max-h-32 overflow-y-auto text-xs text-muted-foreground bg-muted/30 rounded p-2 space-y-0.5">
            <p v-for="(err, i) in parseResult.errors.slice(0, 20)" :key="i">{{ err }}</p>
            <p v-if="parseResult.errors.length > 20" class="text-amber-400">
              ...and {{ parseResult.errors.length - 20 }} more
            </p>
          </div>
        </div>

        <!-- Card ID preview -->
        <div v-if="parseResult.cardIds.length > 0" class="space-y-1">
          <p class="text-xs font-semibold text-muted-foreground">Preview</p>
          <div class="max-h-32 overflow-y-auto text-xs text-muted-foreground bg-muted/30 rounded p-2 space-y-0.5">
            <p v-for="id in parseResult.cardIds.slice(0, 30)" :key="id">{{ id }}</p>
            <p v-if="parseResult.cardIds.length > 30" class="text-purple-400">
              ...and {{ parseResult.cardIds.length - 30 }} more
            </p>
          </div>
        </div>

        <p v-if="importError" class="text-sm text-destructive">{{ importError }}</p>

        <div class="flex gap-3">
          <button
            class="flex-1 px-4 py-2 text-sm font-medium rounded-lg bg-muted text-muted-foreground hover:bg-muted/80 transition-colors"
            @click="reset"
          >
            Back
          </button>
          <button
            class="flex-1 px-4 py-2 text-sm font-medium rounded-lg bg-purple-600 text-white hover:bg-purple-500 transition-colors disabled:opacity-50"
            :disabled="!canImport"
            @click="doImport"
          >
            {{ importing ? "Importing..." : `Import ${parseResult.cardIds.length} Cards` }}
          </button>
        </div>
      </div>

      <!-- Phase 3: Results -->
      <div v-else-if="phase === 'results' && importResult" class="space-y-4 mt-2">
        <div class="space-y-2">
          <p class="text-sm font-medium text-foreground">
            Import complete - {{ totalProcessed }} cards processed
          </p>

          <div class="grid grid-cols-2 gap-2 text-sm">
            <div v-if="importResult.added.length > 0" class="bg-green-500/10 rounded-lg px-3 py-2">
              <span class="text-green-400 font-medium">{{ importResult.added.length }}</span>
              <span class="text-muted-foreground ml-1">added</span>
            </div>
            <div v-if="importResult.upgraded.length > 0" class="bg-purple-500/10 rounded-lg px-3 py-2">
              <span class="text-purple-400 font-medium">{{ importResult.upgraded.length }}</span>
              <span class="text-muted-foreground ml-1">upgraded</span>
            </div>
            <div v-if="importResult.skipped.length > 0" class="bg-muted/30 rounded-lg px-3 py-2">
              <span class="text-muted-foreground font-medium">{{ importResult.skipped.length }}</span>
              <span class="text-muted-foreground ml-1">already owned</span>
            </div>
            <div v-if="importResult.invalid.length > 0" class="bg-red-500/10 rounded-lg px-3 py-2">
              <span class="text-red-400 font-medium">{{ importResult.invalid.length }}</span>
              <span class="text-muted-foreground ml-1">invalid</span>
            </div>
          </div>
        </div>

        <!-- Show invalid card IDs if any -->
        <div v-if="importResult.invalid.length > 0" class="space-y-1">
          <p class="text-xs font-semibold text-red-400">Invalid card IDs</p>
          <div class="max-h-24 overflow-y-auto text-xs text-muted-foreground bg-muted/30 rounded p-2 space-y-0.5">
            <p v-for="id in importResult.invalid.slice(0, 20)" :key="id">{{ id }}</p>
            <p v-if="importResult.invalid.length > 20" class="text-red-400">
              ...and {{ importResult.invalid.length - 20 }} more
            </p>
          </div>
        </div>

        <button
          class="w-full px-4 py-2 text-sm font-medium rounded-lg bg-purple-600 text-white hover:bg-purple-500 transition-colors"
          @click="close"
        >
          Done
        </button>
      </div>
    </DialogContent>
  </Dialog>
</template>

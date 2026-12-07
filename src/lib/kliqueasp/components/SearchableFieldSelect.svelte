<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type { SearchableNodeOption } from "../graph/searchableNodeOptions";
  import SearchableNodeSelect from "./SearchableNodeSelect.svelte";

  export let id = "searchable-field-select";
  export let value = "";
  export let options: SearchableNodeOption[] = [];
  export let ariaLabel = "Search for a JSON field";
  export let emptyOptionLabel = "No field";
  export let required = false;

  const dispatch = createEventDispatcher();
</script>

<SearchableNodeSelect
  {id}
  bind:value
  {options}
  {ariaLabel}
  {required}
  placeholder={emptyOptionLabel}
  includeEmptyOption
  {emptyOptionLabel}
  emptyMessage="No JSON fields available."
  noResultsMessage="No JSON fields match the search."
  singularResultLabel="field found"
  pluralResultLabel="fields found"
  on:change={(event) => dispatch("change", event.detail)}
/>

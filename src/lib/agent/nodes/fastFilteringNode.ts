import { ShoppingState } from "../state";

export async function fastFilteringNode(state: typeof ShoppingState.State) {
  console.log("Fast Filtering Node");
  
  if (!state.searchResults || state.searchResults.length === 0) {
    return { searchResults: [] };
  }

  const budget = state.searchPlan?.constraints?.budget || null;
  const previouslyShownIds = new Set(
    state.searchHistory?.shownProducts?.map(p => String(p.id)) || []
  );

  const uniqueResultsMap = new Map();

  state.searchResults.forEach((item: any) => {
    // 1. Broken data
    if (!item || !item.id || (!item.title && !item.name)) return;
    
    const itemIdStr = String(item.id);

    // 2. Already shown to user in a previous turn
    if (previouslyShownIds.has(itemIdStr)) return;

    // 3. Over budget
    let rawPrice = item.price;
    if (rawPrice && typeof rawPrice === 'object' && rawPrice.amount !== undefined) {
      rawPrice = rawPrice.amount;
    }
    let priceVal = typeof rawPrice === 'number' ? rawPrice : parseFloat((rawPrice || "0").toString().replace(/[^\\d.]/g, ''));
    if (!isNaN(priceVal) && priceVal > 0 && budget && priceVal > budget) return;

    // 4. Duplicate in current batch (keep first matched category/evidence)
    if (!uniqueResultsMap.has(itemIdStr)) {
      uniqueResultsMap.set(itemIdStr, item);
    }
  });

  const filteredResults = Array.from(uniqueResultsMap.values());
  console.log(`Filtered ${state.searchResults.length} down to ${filteredResults.length}`);

  return { searchResults: filteredResults };
}

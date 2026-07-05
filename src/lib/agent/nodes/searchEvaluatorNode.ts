import { ShoppingState } from "../state";

export async function searchEvaluatorNode(state: typeof ShoppingState.State) {
  console.log("Search Evaluator Node");

  const results = state.searchResults || [];
  const expectedCategories = state.searchPlan?.expectedCategories || [];
  
  // Calculate Relevance
  let totalRelevance = 0;
  let totalConfidence = 0;
  results.forEach(r => {
    totalRelevance += r._scores?.relevance || 0;
    totalConfidence += r._scores?.confidence || 0;
  });
  const avgRelevance = results.length > 0 ? totalRelevance / results.length : 0;
  const avgConfidence = results.length > 0 ? totalConfidence / results.length : 0;

  // Calculate Coverage
  let coverage = 100;
  let missingCategories: string[] = [];
  if (expectedCategories.length > 0) {
    const foundCategories = new Set(results.map(r => r._searchEvidence?.expectedCategory).filter(Boolean));
    const matchedCount = expectedCategories.filter(c => foundCategories.has(c)).length;
    coverage = (matchedCount / expectedCategories.length) * 100;
    missingCategories = expectedCategories.filter(c => !foundCategories.has(c));
  } else {
    // If no expected categories, coverage is based on having at least 4 products
    coverage = Math.min(100, (results.length / 4) * 100);
  }

  // Calculate Diversity
  // Naive diversity: ratio of unique categories/names to total items
  const uniqueNames = new Set(results.map(r => (r.title || r.name || r.category || "").split(' ')[0]));
  const diversity = results.length > 0 ? (uniqueNames.size / results.length) * 100 : 0;

  // Calculate Novelty (compared to previous attempt)
  let novelty = 100;
  const previousAttempt = state.searchHistory?.attempts?.[state.searchHistory.attempts.length - 1];
  if (previousAttempt && results.length > 0) {
    // We don't have the previous results IDs easily stored in attempts right now,
    // but we can estimate novelty based on the fast filter since it drops previously shown.
    // If we have results, they must be novel because fastFiltering dropped duplicates.
    novelty = 100;
  } else if (results.length === 0) {
    novelty = 0;
  }

  // Failure Reason
  let failureReason = "";
  if (results.length === 0) {
    failureReason = "No products passed relevance scoring.";
  } else if (coverage < 100 && missingCategories.length > 0) {
    failureReason = `Missing critical expected categories: ${missingCategories.join(", ")}`;
  } else if (results.length < 3) {
    failureReason = "Insufficient total volume of relevant products.";
  }

  const quality = {
    coverage,
    relevance: avgRelevance,
    diversity,
    novelty,
    confidence: avgConfidence,
    failureReason: failureReason || undefined
  };

  const currentAttempt = {
    queries: state.shoppingContext?.richQueries || [],
    productsFound: results.length,
    searchQuality: quality
  };

  return {
    searchHistory: {
      attempts: [currentAttempt] // reducer will append this
    }
  };
}

import { diffLines } from 'diff';
import { compareTwoStrings } from 'string-similarity';

class ComparerService {
  /**
   * Compares two strings and returns a unified diff format and a combined similarity score.
   */
  compareText(text1: string, text2: string): { diffString: string; combinedSimilarity: number } {
    const diff = diffLines(text1, text2);
    let diffString = '';
    diff.forEach(part => {
      if (part.added) {
        diffString += `+ ${part.value}`;
      } else if (part.removed) {
        diffString += `- ${part.value}`;
      } else {
        diffString += `  ${part.value}`;
      }
    });

    // Calculate Jaccard similarity (token-based)
    const words1 = new Set(text1.toLowerCase().match(/\b\w+\b/g) || []);
    const words2 = new Set(text2.toLowerCase().match(/\b\w+\b/g) || []);
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    const jaccardSimilarity = union.size === 0 ? 1 : intersection.size / union.size;

    // Calculate Levenshtein-based similarity (character-based)
    const levenshteinSimilarity = compareTwoStrings(text1, text2);

    // Combine for a more robust score (e.g., weighted average)
    // Adjust weights as necessary to tune the metric
    const combinedSimilarity = (jaccardSimilarity * 0.4 + levenshteinSimilarity * 0.6);

    return { diffString, combinedSimilarity };
  }

  /**
   * Compares two HTTP requests/responses (as strings).
   * Could be extended to parse and compare headers, body separately.
   */
  compareHttp(request1: string, request2: string): { diffString: string; combinedSimilarity: number } {
    return this.compareText(request1, request2);
  }
}

export default new ComparerService();

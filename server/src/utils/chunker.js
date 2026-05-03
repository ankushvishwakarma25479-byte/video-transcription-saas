/**
 * Chunks an array of words from Whisper verbose_json into ~30s sliding windows
 * with a 5-second overlap.
 * 
 * @param {Array<{word: string, start: number, end: number}>} words
 * @param {number} windowSize - Default 30s
 * @param {number} overlap - Default 5s
 * @returns {Array<{startTime: number, endTime: number, text: string}>}
 */
const chunkWordsToWindows = (words, windowSize = 30, overlap = 5) => {
  if (!words || words.length === 0) return [];
  
  const chunks = [];
  let currentWindowStart = 0;
  
  const maxEnd = words[words.length - 1].end;
  
  while (currentWindowStart < maxEnd) {
    const currentWindowEnd = currentWindowStart + windowSize;
    
    // Find words that fall within [currentWindowStart, currentWindowEnd]
    const windowWords = words.filter(
      w => w.start >= currentWindowStart && w.start < currentWindowEnd
    );
    
    if (windowWords.length > 0) {
      chunks.push({
        startTime: windowWords[0].start,
        endTime: windowWords[windowWords.length - 1].end,
        text: windowWords.map(w => w.word).join(' ').trim()
      });
    }
    
    currentWindowStart += (windowSize - overlap);
  }
  
  return chunks;
};

module.exports = { chunkWordsToWindows };

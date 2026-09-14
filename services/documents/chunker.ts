export interface TextChunk {
  content: string
  pageNumber: number
  chunkIndex: number
}

export function chunkText(text: string, chunkSize = 800, overlap = 100): TextChunk[] {
  const chunks: TextChunk[] = []
  const words = text.split(/\s+/)
  let chunkIndex = 0
  let wordIndex = 0

  while (wordIndex < words.length) {
    const chunkWords = words.slice(wordIndex, wordIndex + chunkSize)
    const content = chunkWords.join(' ').trim()
    if (content.length > 50) {
      chunks.push({
        content,
        pageNumber: Math.floor(chunkIndex / 3) + 1,
        chunkIndex
      })
      chunkIndex++
    }
    wordIndex += chunkSize - overlap
  }

  return chunks
}

export function chunkByPages(pages: string[]): TextChunk[] {
  const chunks: TextChunk[] = []

  pages.forEach((pageText, pageIndex) => {
    const pageChunks = chunkText(pageText, 600, 80)
    pageChunks.forEach((chunk, idx) => {
      chunks.push({
        ...chunk,
        pageNumber: pageIndex + 1,
        chunkIndex: chunks.length + idx
      })
    })
  })

  return chunks
}

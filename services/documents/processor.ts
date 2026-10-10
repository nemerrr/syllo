import { chunkText } from './chunker'

export async function extractTextFromBuffer(buffer: Buffer, mimeType: string, fileName: string): Promise<string> {
  if (mimeType === 'application/pdf' || fileName.endsWith('.pdf')) {
    try {
      // Use the internal module path to avoid pdf-parse loading its test file on import
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const pdfParse = require('pdf-parse/lib/pdf-parse.js')
      const data = await pdfParse(buffer)
      return data.text || ''
    } catch (e) {
      console.error('PDF parse error:', e)
      // Fallback: return empty so the route can still store the file as "ready" with no chunks
      return ''
    }
  }

  if (mimeType.includes('officedocument.wordprocessingml') || fileName.endsWith('.docx')) {
    try {
      const mammoth = await import('mammoth')
      const result = await mammoth.extractRawText({ buffer })
      return result.value
    } catch (e) {
      console.error('DOCX parse error:', e)
      return ''
    }
  }

  if (mimeType.startsWith('text/') || fileName.endsWith('.txt')) {
    return buffer.toString('utf-8')
  }

  return ''
}

export { chunkText }

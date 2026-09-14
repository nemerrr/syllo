import { chunkText } from './chunker'

export async function extractTextFromBuffer(buffer: Buffer, mimeType: string, fileName: string): Promise<string> {
  if (mimeType === 'application/pdf' || fileName.endsWith('.pdf')) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const pdfParse = require('pdf-parse')
      const data = await pdfParse(buffer)
      return data.text
    } catch (e) {
      console.error('PDF parse error:', e)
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

import { chunkText } from './chunker'

async function extractPdfWithGPT4o(buffer: Buffer, fileName: string): Promise<string> {
  if (!process.env.OPENAI_API_KEY) return ''
  const base64 = buffer.toString('base64')
  const dataUrl = `data:application/pdf;base64,${base64}`
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      max_tokens: 8000,
      messages: [{
        role: 'user',
        content: [
          { type: 'file', file: { filename: fileName, file_data: dataUrl } },
          { type: 'text', text: 'Extract and transcribe ALL the text content from this document exactly as written. Include all headings, paragraphs, lists, and details. Output only the extracted text with no extra commentary or formatting changes.' },
        ],
      }],
    }),
  })
  if (!res.ok) {
    console.error('GPT-4o PDF extraction error:', res.status)
    return ''
  }
  const data = await res.json()
  return data.choices?.[0]?.message?.content || ''
}

export async function extractTextFromBuffer(buffer: Buffer, mimeType: string, fileName: string): Promise<string> {
  if (mimeType === 'application/pdf' || fileName.endsWith('.pdf')) {
    // Use GPT-4o for reliable PDF extraction (pdf-parse requires browser APIs unavailable on Vercel)
    try {
      const text = await extractPdfWithGPT4o(buffer, fileName)
      if (text && text.trim().length >= 5) return text
    } catch (e) {
      console.error('GPT-4o PDF extraction failed:', e)
    }
    return ''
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

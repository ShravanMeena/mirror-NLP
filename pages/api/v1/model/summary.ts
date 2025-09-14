import {NextApiRequest, NextApiResponse} from "next";
import {getValueFromEnv} from "@/utils/env";


export const getSummaryPrompt = ({columns, rows, question}:
                                   { columns?: string[], rows?: string[][], question: string }) => {
  return `
${columns?.join(", ")}
---
${rows?.slice(0, 30).map(row => row.join(", ")).join("\n")}
---
Question: ${question}?
Generate a report based on the questions and data.
---
Report: 
`
}

export interface AnswerResponse {
  text: string
  data: unknown
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<AnswerResponse>
) {
  const [question, columns, rows] = [req.body.question, req.body.columns, req.body.rows]
  //  last 2048 tokens
  const prompt = getSummaryPrompt({columns, rows, question}).slice(-2048)
  const apiKey = getValueFromEnv('GEMINI_API_KEY')
  const model = process.env.GEMINI_MODEL || 'gemini-1.5-pro'
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.6,
      maxOutputTokens: 256,
      stopSequences: ["#", ";", "--"],
    }
  }
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  if (!r.ok) {
    return res.status(200).json({ text: '', data: await r.text() })
  }
  const data = await r.json()
  const text = (data?.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('')
  res.status(200).json({text, data})
}

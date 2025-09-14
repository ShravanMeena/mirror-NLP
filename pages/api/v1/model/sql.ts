import {NextApiRequest, NextApiResponse} from "next";
import {CopilotResponse} from "@/utils/models/copilot";
import {BASE_TEMPLATE} from "@/utils/prompt";
import {ErrorResponse} from "@/utils/response";
import {getValueFromEnv} from "@/utils/env";

const getSQLPrompt = ({question}: { question: string }) => {
  return `${BASE_TEMPLATE}
---
# Question:
# ${question}?
---
SELECT`
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<CopilotResponse | ErrorResponse>
) {

  const prompt = getSQLPrompt({question: req.body.question})
  const start = Date.now()
  try {
    const apiKey = getValueFromEnv('GEMINI_API_KEY')
    const model = process.env.GEMINI_MODEL || 'gemini-1.5-pro'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
    const body = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: req.body.max ?? 256,
        stopSequences: ["#", ";", "--"],
      }
    }
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
    if (!r.ok) {
      return res.status(200).json({ error: await r.text() })
    }
    const data = await r.json()
    let text = (data?.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('')
    // Sanitize: strip Markdown fences and keep only the first SQL statement
    const fenced = text.match(/```(?:sql)?\s*([\s\S]*?)```/i)
    if (fenced && fenced[1]) {
      text = fenced[1]
    }
    text = text.replace(/^\s*SQL\s*:\s*/i, '').trim()
    const sqlMatch = text.match(/(SELECT|WITH)\b[\s\S]*/i)
    if (sqlMatch) {
      text = sqlMatch[0]
    }
    text = text.split(';')[0].trim()
    const result: CopilotResponse = {
      time: Date.now() - start,
      choices: [{ order: 0, text }],
      data,
    }
    res.status(200).json(result)
  } catch (e: any) {
    res.status(200).json({ error: e?.message ?? 'Gemini request failed' })
  }
}

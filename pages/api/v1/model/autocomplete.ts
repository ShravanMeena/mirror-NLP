import {NextApiRequest, NextApiResponse} from "next";
import {CopilotResponse} from "@/utils/models/copilot";
import {ErrorResponse} from "@/utils/response";
import {getValueFromEnv} from "@/utils/env";

const getPrompt = ({input}:{input: string}) => {
  return `// We have a NBA dataset, include teams, players, and games.
//  I will give you a user input, you will autocomplete the input, give me 5 suggestions with json array.
// === EXAMPLE START ===
// INPUT: "Who are the top"
// SUGGESTIONS: ["Who are the top scorers?", "Who are the top 3 scorers of Warriors?", "Who are the top scorers in 2021?", " Who are the best 3 scorers in 2019", "Who are the top 3 scorers in 2021?"]
// === EXAMPLE END ===

INPUT: "${input}"
`
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<CopilotResponse | ErrorResponse>
) {

  const prompt = getPrompt({input: req.body.input})
  const start = Date.now()
  try {
    const apiKey = getValueFromEnv('GEMINI_API_KEY')
    const model = process.env.GEMINI_MODEL || 'gemini-1.5-pro'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
    const body = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: req.body.max ?? 128,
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
    const text = (data?.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('')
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

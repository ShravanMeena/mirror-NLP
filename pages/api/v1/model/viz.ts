import {NextApiRequest, NextApiResponse} from "next";
import {CopilotResponse} from "@/utils/models/copilot";
import {ErrorResponse} from "@/utils/response";
import {getValueFromEnv} from "@/utils/env";

const getVegaPrompt = ({columns, rows}:
                         { columns?: string[], rows?: string[][] }) => {
  return `// You are given a json, is vega schema defined, and a vega spec.
// EXAMPLE:
// ==================
// DATA csv format
// --------------------
// name, country, count
// A, USA, 28
// A, CN, 55
// B, USA, 43
// C, USA, 91
// D, DE, 81
// D, CN, 53
// =====================
// your vega spec:
// #START_SPEC#
// {
//   "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
//   "description": "A simple bar chart with embedded data.",
//   "data": {
//     "values": [
//       {"name": "A", "country": "USA", "count": 28},
//       {"name": "A", "country": "CN", "count": 55},
//       {"name": "B", "country": "USA", "count": 43},
//       {"name": "C", "country": "USA", "count": 91},
//       {"name": "D", "country": "DE", "count": 81},
//       {"name": "D", "country": "CN", "count": 53}
//     ]
//   },
//   "mark": "bar",
//   "encoding": {
//     "x": {"field": "country", "type": "nominal", "axis": {"labelAngle": 0}},
//     "y": {"field": "count", "type": "quantitative"},
//     "color": {"field": "name", "type": "nominal"}
//   }
// }
// #END_SPEC#



==================
DATA csv format
--------------------
${columns?.join(", ")}
${rows?.slice(0, 30).map(row => row.join(", ")).join("\n")}
=====================
your vega spec:
#START_SPEC#
`
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<CopilotResponse | ErrorResponse>
) {

  const {columns, rows}= req.body.sqlData
  const prompt = getVegaPrompt({columns, rows})
  const start = Date.now()
  try {
    const apiKey = getValueFromEnv('GEMINI_API_KEY')
    const model = process.env.GEMINI_MODEL || 'gemini-1.5-pro'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
    const body = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: req.body.max ?? 800,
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
      choices: [{ order: 0, text: text?.trim() }],
      data,
    }
    res.status(200).json(result)
  } catch (e: any) {
    res.status(200).json({ error: e?.message ?? 'Gemini request failed' })
  }
}

import {NextApiRequest, NextApiResponse} from "next";
import { getValueFromEnv } from "@/utils/env";
import {getSQLEditorPrompt} from "@/utils/prompt";

export interface EditResponse {
    sql: string
    data: unknown

}

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse<EditResponse>
) {
    const prompt = `You are a SQL assistant. Apply the following instruction to modify the SQL. \nInstruction: ${req.body.instruction}\n---SQL---\n${getSQLEditorPrompt({
            question: req.body.question,
            sql: req.body.sql,
            histories: req.body.histories,
        })}\n---SQL---\nReturn only the updated SQL between the ---SQL--- markers.`

    const apiKey = getValueFromEnv('GEMINI_API_KEY')
    const model = process.env.GEMINI_MODEL || 'gemini-1.5-pro'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
    const body = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 512,
            stopSequences: ["#", ";", "--"],
        }
    }
    const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    })
    const data = await r.json()
    const raw = (data?.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('')
    const sql = (raw.split("---SQL---")[1] || raw).trim()
    res.status(200).json({sql, data})
}

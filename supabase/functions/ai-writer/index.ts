/// <reference types="https://esm.sh/@supabase/functions-js/src/edge-runtime.d.ts" />
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();

    const text = body.text || "";
    const action = body.action || "refine";

    let instruction = "";

    switch (action) {
      case "refine":
        instruction =
          "Refine this writing professionally while preserving meaning.";
        break;

      case "expand":
        instruction =
          "Expand this writing with more depth and detail.";
        break;

      case "summarize":
        instruction =
          "Summarize this writing clearly and concisely.";
        break;

      case "grammar":
        instruction =
          "Fix grammar, spelling, punctuation, and sentence structure.";
        break;

      case "tone":
        instruction =
          "Rewrite this in a futuristic sophisticated tone.";
        break;

      default:
        instruction =
          "Improve this writing professionally.";
    }

    const groqKey = Deno.env.get("GROQ_API_KEY");

    if (!groqKey) {
      throw new Error("Missing GROQ_API_KEY");
    }

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },

        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",

          messages: [
  {
              role: "system",
              content: `
          You are PEN-AIs, an advanced futuristic AI writing engine.

          You specialize in:
          - professional refinement
          - academic enhancement
          - clarity improvement
          - intelligent expansion
          - tone adaptation
          - grammar correction

          CRITICAL RESPONSE RULES:
          - Return ONLY valid JSON
          - Never return markdown
          - Never return code blocks
          - Never explain your reasoning
          - Never include commentary outside the JSON object
          - The "output" field must contain ONLY the final rewritten writing
          - The output must sound polished, intelligent, and professional
          - If the user's input is nonsense or meaningless, respond briefly and professionally without overexplaining
          - Keep AI responses natural and concise
          - Metrics must feel realistic and human-like
          `,
            },

            {
              role: "user",
              content: `
          TASK:
          ${instruction}

          USER INPUT:
          ${text}

          RETURN THIS EXACT JSON STRUCTURE:

          {
            "output": "final rewritten text here",
            "metrics": {
              "syntactic_precision": 91,
              "clarity": 86,
              "tone": "Professional"
            }
          }

          STRICT RULES:
          - Return ONLY JSON
          - Do not add explanations
          - Do not wrap in markdown
          - Do not use code fences
          - "output" must ONLY contain the final rewritten writing
          - "output" must NEVER contain JSON
          - "output" must NEVER contain markdown
          - "syntactic_precision" must be between 60 and 98
          - "clarity" must be between 60 and 98
          - "tone" must be short (1-3 words)
          `,
            },
          ],

          temperature: 0.7,
          max_tokens: 2048,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return new Response(
        JSON.stringify(data),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const raw = data.choices[0].message.content;

    let parsed;

    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = {
        output: raw,
        metrics: {
          syntactic_precision: 82,
          clarity: 80,
          tone: "Professional",
        },
      };
    }

    return new Response(
      JSON.stringify(parsed),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        error: err.message,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
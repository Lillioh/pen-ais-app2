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
              content:
                "You are an advanced AI writing assistant and writing analyst.",
            },

            {
              role: "user",
              content: `
${instruction}

TEXT:
${text}

Return ONLY valid JSON.

Format:
{
  "output": "improved text here",

  "metrics": {
    "syntactic_precision": 91,
    "clarity": 86,
    "tone": "Academic"
  }
}

Rules:
- syntactic_precision must be between 60-98
- clarity must be between 60-98
- tone should be 1-3 words
- output must contain the rewritten text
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
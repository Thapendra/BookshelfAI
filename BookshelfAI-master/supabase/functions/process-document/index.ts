import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { extractedText, documentId } = await req.json();

    if (!extractedText) {
      throw new Error('No extracted text provided');
    }

    console.log('Processing document:', documentId);

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Generate summary
    const summaryResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: 'You are an expert at summarizing educational content. Create a clear, concise summary highlighting the key points and main concepts.'
          },
          {
            role: 'user',
            content: `Summarize the following educational content:\n\n${extractedText}`
          }
        ],
        max_tokens: 1000
      }),
    });

    if (!summaryResponse.ok) {
      const errorText = await summaryResponse.text();
      console.error('Summary API error:', errorText);
      throw new Error('Failed to generate summary');
    }

    const summaryData = await summaryResponse.json();
    const summary = summaryData.choices[0].message.content;

    // Generate FAQs
    const faqResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: 'You are an expert at creating educational FAQs. Generate 7-10 frequently asked questions with clear, detailed answers based on the content. Return as a JSON array with objects containing "question" and "answer" fields.'
          },
          {
            role: 'user',
            content: `Generate FAQs for:\n\n${extractedText}`
          }
        ],
        max_tokens: 1500
      }),
    });

    if (!faqResponse.ok) {
      const errorText = await faqResponse.text();
      console.error('FAQ API error:', errorText);
      throw new Error('Failed to generate FAQs');
    }

    const faqData = await faqResponse.json();
    let faqs;
    try {
      const faqContent = faqData.choices[0].message.content;
      // Extract JSON from markdown code blocks if present
      const jsonMatch = faqContent.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      const jsonStr = jsonMatch ? jsonMatch[1] : faqContent;
      faqs = JSON.parse(jsonStr);
    } catch (e) {
      console.error('Failed to parse FAQs JSON:', e);
      // Fallback: create basic FAQ structure
      faqs = [{
        question: "What is this document about?",
        answer: summary.substring(0, 200)
      }];
    }

    console.log('Successfully processed document');

    return new Response(
      JSON.stringify({
        summary,
        faqs
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error processing document:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

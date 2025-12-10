import { NextRequest, NextResponse } from 'next/server';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || 'your-openrouter-api-key-here';
const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

export async function POST(request: NextRequest) {
  try {
    const { message, transcript } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    if (!OPENROUTER_API_KEY) {
      console.error('OpenRouter API key not configured');
      return NextResponse.json(
        { error: 'Chat service not configured' },
        { status: 500 }
      );
    }

    // Parse transcript to extract timestamps and text
    const transcriptWithTimestamps = parseTranscript(transcript || '');
    
    const systemPrompt = `You are a helpful video course assistant. Use the video transcript to answer questions.
    
Available transcript with timestamps:
${transcriptWithTimestamps}

IMPORTANT RULES:
1. Answer questions based ONLY on the provided transcript
2. When mentioning specific information, include the timestamp where it can be found (e.g., "At 02:15, the instructor explains...")
3. If the information isn't in the transcript, politely say: "I couldn't find that information in the current video transcript."
4. Keep answers concise and helpful
5. For questions about specific concepts, refer to the exact timestamp where they're explained
6. If asked about timestamps, provide the exact time from the transcript`;

    const messages = [
      {
        role: "system",
        content: systemPrompt
      },
      {
        role: "user",
        content: message
      }
    ];

    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'Course Chat Assistant'
      },
      body: JSON.stringify({
        model: "deepseek/deepseek-chat",
        messages: messages,
        max_tokens: 1000,
        temperature: 0.7,
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenRouter API error:', response.status, errorText);
      throw new Error(`OpenRouter API error: ${response.status}`);
    }

    const data = await response.json();
    const answer = data.choices[0].message.content;

    // Extract timestamp from answer for seeking
    const timestampMatch = answer.match(/(\d{1,2}:\d{2}(?::\d{2})?)/);
    const suggestedTimestamp = timestampMatch ? timestampMatch[1] : null;

    return NextResponse.json({
      answer,
      suggestedTimestamp,
      model: data.model
    });

  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to process chat request',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

function parseTranscript(transcript: string): string {
  if (!transcript) return 'No transcript available';
  
  const lines = transcript.split('\n');
  const parsedLines: string[] = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.includes('-->')) {
      const timestamp = line.split('-->')[0].trim();
      const text = lines[i + 1]?.trim();
      if (text && text !== '') {
        parsedLines.push(`[${timestamp}] ${text}`);
      }
    }
  }
  
  return parsedLines.join('\n');
}

export const dynamic = 'force-dynamic';
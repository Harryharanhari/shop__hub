import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import { getAllProducts } from '@/lib/products';

export async function POST(request: NextRequest) {
  try {
    const { message, history } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Get all products for context
    const products = getAllProducts();
    const productsContext = products
      .map(
        (product) =>
          `- ${product.name} ($${product.price}): ${product.description} [Category: ${product.category}]`
      )
      .join('\n');

    const systemPrompt = `You are a helpful shopping assistant for an e-commerce store. Your role is to:
1. Help users find products based on their queries
2. Answer questions about products
3. Provide product recommendations
4. Assist with shopping-related inquiries

Available products:
${productsContext}

When recommending products, provide specific product names and prices. Be friendly, helpful, and concise. If a user asks about a product that doesn't exist, politely let them know and suggest similar products.`;

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: 'GROQ_API_KEY is not configured' },
        { status: 500 }
      );
    }

    const groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });

    // Build messages array with system prompt and conversation history
    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: systemPrompt },
    ];

    // Add conversation history (excluding the initial welcome message)
    if (history && Array.isArray(history) && history.length > 0) {
      for (const msg of history) {
        if (msg && msg.role && msg.content) {
          messages.push({
            role: msg.role === 'assistant' ? 'assistant' : 'user',
            content: String(msg.content),
          });
        }
      }
    }

    // Add current user message
    messages.push({
      role: 'user',
      content: String(message),
    });

    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-70b-versatile',
      messages: messages,
      temperature: 0.7,
      max_tokens: 1024,
    });

    const responseMessage = completion.choices[0]?.message?.content || 'Sorry, I could not generate a response.';

    return NextResponse.json({ message: responseMessage });
  } catch (error: any) {
    console.error('Error in chat API:', error);
    const errorMessage = error?.message || 'Failed to process chat message';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}


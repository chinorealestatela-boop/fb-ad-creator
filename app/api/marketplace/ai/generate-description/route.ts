import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { prisma } from "@/app/lib/prisma";
import { conditionLabel } from "@/app/lib/marketplace/constants";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { productId } = body;
    if (!productId) {
      return NextResponse.json({ error: "productId is required" }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { template: true },
    });
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const template = product.template;
    const tags = product.tags
      ? product.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    const facts = [
      `Product name: ${product.name}`,
      `Category: ${product.category}`,
      `Condition: ${conditionLabel(product.condition)}`,
      product.brand ? `Brand: ${product.brand}` : null,
      `Price: $${product.price}`,
      product.description ? `Seller notes / raw description: ${product.description}` : null,
      tags.length ? `Tags: ${tags.join(", ")}` : null,
      product.location ? `Location: ${product.location}` : null,
      product.shippingAvailable ? "Shipping available" : null,
      product.pickupAvailable ? "Local pickup available" : null,
    ]
      .filter(Boolean)
      .join("\n");

    const templateGuidance = template
      ? `\nListing template: "${template.name}" (category: ${template.category})\n${
          template.promptGuidance ? `Guidance: ${template.promptGuidance}\n` : ""
        }${template.toneNotes ? `Tone: ${template.toneNotes}\n` : ""}${
          template.defaultCta ? `Preferred call-to-action style: ${template.defaultCta}\n` : ""
        }`
      : "";

    const prompt = `You are an expert Facebook Marketplace copywriter and SEO strategist. Write a listing for the item below that maximizes search visibility, click-through, and buyer trust, while staying 100% honest to the facts provided (never invent condition, features, or history that weren't given).

ITEM FACTS
${facts}
${templateGuidance}

Return ONLY a valid JSON object (no markdown, no code fences, no explanation) with exactly these fields:
{
  "title": "Optimized listing title, keyword-rich, under 100 characters, no ALL CAPS or excessive punctuation",
  "alternativeTitles": ["2 alternative title variations"],
  "description": "Long-form description (120-220 words): open with a hook, describe the item and condition honestly, cover key selling points as short paragraphs, close with logistics (pickup/shipping/location) and a call to action",
  "shortDescription": "Condensed description (2-3 sentences, under 300 characters) for quick-glance previews",
  "bulletPoints": ["4-6 punchy bullet points highlighting key features/selling points"],
  "keywords": ["8-12 SEO keywords/phrases a buyer would search for this item"],
  "callToAction": "One short, direct call-to-action sentence (e.g. 'Message me to arrange pickup today!')"
}`;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1500,
      messages: [{ role: "user", content: prompt }],
    });

    const rawText = message.content[0].type === "text" ? message.content[0].text : "";
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ error: "Failed to parse AI response as JSON" }, { status: 500 });
    }

    const generated = JSON.parse(jsonMatch[0]);
    const required = [
      "title",
      "description",
      "shortDescription",
      "bulletPoints",
      "keywords",
      "callToAction",
    ];
    for (const field of required) {
      if (!generated[field]) {
        return NextResponse.json({ error: `AI response missing field: ${field}` }, { status: 500 });
      }
    }

    return NextResponse.json(generated);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * AI-based Artwork Pricing Service
 * Uses OpenAI to estimate artwork prices based on visual analysis and comparable data
 */

const axios = require('axios');

/**
 * Estimate artwork price using AI analysis
 * @param {Object} params - Pricing parameters
 * @param {Object} params.analysis - Google Vision analysis results
 * @param {Array} params.worldComps - Comparable artworks from museums
 * @param {Object} params.metadata - Artwork metadata (dimensions, medium, etc.)
 * @returns {Promise<Object>} Pricing estimate
 */
async function estimatePriceWithAI({ analysis, worldComps, metadata }) {
  const openaiApiKey = process.env.OPENAI_API_KEY;
  
  if (!openaiApiKey) {
    throw new Error('OpenAI API key not configured');
  }

  // Build context for AI
  const context = buildPricingContext({ analysis, worldComps, metadata });

  try {
    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-4o-mini', // Cost-effective model
        messages: [
          {
            role: 'system',
            content: `אתה מעריך מחירים מומחה לאמנות. תפקידך להעריך מחיר ליצירות אמנות בהתבסס על:
- ניתוח ויזואלי (צבעים, סגנון, תוכן)
- ממדים וטכניקה
- השוואה ליצירות דומות במוזיאונים
- תקני שוק האמנות

העריכה שלך צריכה להיות מציאותית ומבוססת על הנתונים שקיבלת.
תן תשובה בפורמט JSON בלבד, ללא טקסט נוסף:
{
  "estimatedPrice": { "min": number, "max": number, "currency": "USD" },
  "confidence": "low" | "medium" | "high",
  "reasoning": "הסבר בעברית למה בחרת במחיר הזה",
  "factors": ["גורם 1", "גורם 2", ...]
}`
          },
          {
            role: 'user',
            content: context
          }
        ],
        temperature: 0.3, // Lower temperature for more consistent pricing
        response_format: { type: "json_object" }
      },
      {
        headers: {
          'Authorization': `Bearer ${openaiApiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );

    const aiResponse = response.data.choices[0].message.content;
    const pricingData = JSON.parse(aiResponse);

    return {
      suggested: {
        range: [pricingData.estimatedPrice.min, pricingData.estimatedPrice.max],
        currency: pricingData.estimatedPrice.currency,
        basedOn: 'ai_visual_analysis',
        confidence: pricingData.confidence
      },
      explainability: {
        source: 'AI Analysis (OpenAI GPT-4)',
        methodology: pricingData.reasoning,
        factors: pricingData.factors,
        disclaimer: 'הערכה זו מבוססת על ניתוח ויזואלי ונתוני השוואה. מומלץ לקבל חוות דעת מקצועית נוספת.'
      }
    };

  } catch (error) {
    console.error('❌ AI pricing error:', error.response?.data || error.message);
    throw new Error('Failed to estimate price with AI: ' + (error.response?.data?.error?.message || error.message));
  }
}

/**
 * Build context string for AI pricing
 */
function buildPricingContext({ analysis, worldComps, metadata }) {
  let context = '# פרטי היצירה להערכת מחיר\n\n';

  // Metadata
  if (metadata) {
    context += '## מטא-נתונים:\n';
    if (metadata.title) context += `- כותרת: ${metadata.title}\n`;
    if (metadata.year) context += `- שנה: ${metadata.year}\n`;
    if (metadata.dimensions) context += `- ממדים: ${metadata.dimensions}\n`;
    if (metadata.medium) context += `- טכניקה: ${metadata.medium}\n`;
    context += '\n';
  }

  // Visual analysis
  if (analysis) {
    context += '## ניתוח ויזואלי (Google Vision):\n';
    
    if (analysis.labels && analysis.labels.length > 0) {
      context += '### תגיות זוהו:\n';
      analysis.labels.slice(0, 10).forEach(label => {
        context += `- ${label.description} (${(label.score * 100).toFixed(0)}% ביטחון)\n`;
      });
      context += '\n';
    }

    if (analysis.dominantColors && analysis.dominantColors.length > 0) {
      context += '### צבעים דומיננטיים:\n';
      analysis.dominantColors.slice(0, 5).forEach(color => {
        context += `- ${color.color} (${(color.score * 100).toFixed(0)}% נוכחות)\n`;
      });
      context += '\n';
    }
  }

  // World comparables
  if (worldComps) {
    const totalComps = (worldComps.met?.length || 0) + (worldComps.aic?.length || 0);
    if (totalComps > 0) {
      context += `## יצירות דומות שנמצאו במוזיאונים (${totalComps}):\n`;
      
      if (worldComps.met && worldComps.met.length > 0) {
        context += '### Metropolitan Museum:\n';
        worldComps.met.slice(0, 3).forEach(art => {
          context += `- "${art.title}" מאת ${art.artist}`;
          if (art.date) context += ` (${art.date})`;
          context += '\n';
        });
        context += '\n';
      }

      if (worldComps.aic && worldComps.aic.length > 0) {
        context += '### Art Institute of Chicago:\n';
        worldComps.aic.slice(0, 3).forEach(art => {
          context += `- "${art.title}" מאת ${art.artist}`;
          if (art.date) context += ` (${art.date})`;
          context += '\n';
        });
        context += '\n';
      }
    }
  }

  context += `
## הנחיות להערכת מחיר:
1. שקול את ממדי היצירה (גדולה יותר = בדרך כלל יקרה יותר)
2. שקול את הטכניקה (שמן על בד > אקריליק > אקוורל בדרך כלל)
3. שקול את הסגנון והמורכבות על בסיס הניתוח הויזואלי
4. השתמש ביצירות הדומות כנקודת התייחסות לשוק
5. עבור אמן לא מוכר, המחירים צריכים להיות מתונים ($200-$5,000 בדרך כלל)
6. תן טווח סביר (לא צר מדי ולא רחב מדי)

בהתבסס על כל הנתונים הללו, מה הערכת המחיר שלך ליצירה זו?`;

  return context;
}

/**
 * Alternative: Simple rule-based pricing (fallback if AI fails)
 */
function estimatePriceByRules({ analysis, metadata }) {
  const { widthCm, heightCm, medium } = metadata;
  
  let basePrice = 200; // Minimum base price
  let multiplier = 1;

  // Size factor
  if (widthCm && heightCm) {
    const areaCm2 = widthCm * heightCm;
    const areaM2 = areaCm2 / 10000;
    
    if (areaM2 < 0.25) multiplier = 1; // Small
    else if (areaM2 < 1) multiplier = 1.5; // Medium
    else if (areaM2 < 2) multiplier = 2.5; // Large
    else multiplier = 4; // Very large
  }

  // Medium factor
  const mediumLower = (medium || '').toLowerCase();
  if (mediumLower.includes('oil') || mediumLower.includes('שמן')) {
    basePrice *= 2;
  } else if (mediumLower.includes('acrylic') || mediumLower.includes('אקריליק')) {
    basePrice *= 1.5;
  }

  // Complexity factor (based on labels)
  if (analysis?.labels && analysis.labels.length > 8) {
    multiplier *= 1.2; // More complex composition
  }

  const estimatedPrice = Math.round(basePrice * multiplier);
  const priceRange = [
    Math.round(estimatedPrice * 0.7),
    Math.round(estimatedPrice * 1.5)
  ];

  return {
    suggested: {
      range: priceRange,
      currency: 'USD',
      basedOn: 'rule_based_estimation',
      confidence: 'low'
    },
    explainability: {
      source: 'Rule-Based Estimation',
      methodology: `הערכה בסיסית על בסיס כללים: ממדים (${widthCm}x${heightCm} ס"מ), טכניקה (${medium}), ומורכבות ויזואלית. הערכה זו היא אומדן ראשוני בלבד.`,
      factors: [
        `גודל: ${metadata.dimensions || 'לא צוין'}`,
        `טכניקה: ${medium || 'לא צוינה'}`,
        'ניתוח בסיסי ללא נתוני שוק'
      ],
      disclaimer: 'זוהי הערכה גסה מאוד. מומלץ לקבל חוות דעת מקצועית.'
    }
  };
}

module.exports = {
  estimatePriceWithAI,
  estimatePriceByRules
};

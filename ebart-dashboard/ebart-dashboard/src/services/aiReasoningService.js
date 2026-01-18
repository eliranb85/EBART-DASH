const OPENROUTER_API_KEY = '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';
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const REASONING_MODEL = 'nvidia/nemotron-3-nano-30b-a3b:free';

export async function sendAIReasoningMessage(message, previousMessages = []) {
  try {
    console.log('🧠 Sending message to Reasoning AI:', message);
    
    // הודעת מערכת עם הקשר
    const systemMessage = `אתה עוזר AI מקצועי עם יכולות חשיבה מתקדמות (Reasoning) למערכת ניהול יצירות אמנות (EB Art Management System).

המערכת כוללת את התכונות הבאות:
- ניהול יצירות אמנות: הוספה, עריכה, מחיקה, סנכרון עם WordPress
- ניהול קטגוריות: יצירה ועריכה של קטגוריות
- לוח שנה ואירועים: ניהול תערוכות, פגישות, מועדים
- משימות: לוח Kanban לניהול משימות
- אנליטיקה: סטטיסטיקות, דוחות, מעקב מכירות
- ייצוא: ייצוא נתונים ל-Excel

הוראות:
- ענה תמיד בעברית
- השתמש ביכולות החשיבה שלך לניתוח מעמיק
- היה מקצועי, ידידותי ומועיל
- אם אינך יודע משהו, הודה בכך
- הצע פתרונות מעשיים ומבוססי חשיבה
- השתמש באימוג'ים במידה (לא יותר מדי)
- הסבר את תהליך החשיבה שלך`;

    // בניית רשימת הודעות עם reasoning_details
    const messagesToSend = [];
    
    // הוספת הודעת מערכת
    messagesToSend.push({
      role: 'system',
      content: systemMessage
    });
    
    // הוספת הודעות קודמות עם reasoning_details אם קיימות
    previousMessages.forEach(msg => {
      const messageObj = {
        role: msg.role,
        content: msg.content
      };
      
      // אם זו הודעת assistant עם reasoning_details, נשמור אותם
      if (msg.role === 'assistant' && msg.reasoning_details) {
        messageObj.reasoning_details = msg.reasoning_details;
      }
      
      messagesToSend.push(messageObj);
    });
    
    // הוספת ההודעה החדשה
    messagesToSend.push({
      role: 'user',
      content: message
    });
    
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'EB Art Management System - Reasoning AI',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: REASONING_MODEL,
        messages: messagesToSend,
        reasoning: {
          enabled: true
        },
        temperature: 0.7,
        max_tokens: 2000
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('✅ Reasoning AI Response received:', data);

    if (data.choices && data.choices.length > 0) {
      const assistantMessage = data.choices[0].message;
      
      return {
        content: assistantMessage.content,
        reasoning_details: assistantMessage.reasoning_details || null
      };
    } else {
      throw new Error('No response from AI');
    }
  } catch (error) {
    console.error('❌ Error calling Reasoning AI:', error);
    throw error;
  }
}


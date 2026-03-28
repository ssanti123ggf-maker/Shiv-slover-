import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const tutorModel = "gemini-3-flash-preview";

export async function* getTutorResponseStream(message: string, history: { role: string, text: string }[]) {
  const responseStream = await ai.models.generateContentStream({
    model: tutorModel,
    contents: [
        ...history.map(h => ({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: h.text }] })),
        { role: 'user', parts: [{ text: message }] }
    ],
    config: {
        systemInstruction: "You are The slover Tutor, a helpful and encouraging AI tutor. Your goal is to explain complex concepts simply, provide examples, and help students learn. Use Markdown for formatting. Be concise but thorough.",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
    }
  });

  for await (const chunk of responseStream) {
    yield { text: chunk.text, groundingChunks: undefined };
  }
}

export async function* getSearchResponseStream(message: string, history: { role: string, text: string }[]) {
  const responseStream = await ai.models.generateContentStream({
    model: tutorModel,
    contents: [
        ...history.map(h => ({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: h.text }] })),
        { role: 'user', parts: [{ text: message }] }
    ],
    config: {
        systemInstruction: "You are The slover Search Assistant. Your goal is to provide accurate, real-time information using Google Search. Always cite your sources and provide links to the original content. Use Markdown for formatting.",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        tools: [{ googleSearch: {} }]
    }
  });

  for await (const chunk of responseStream) {
    const groundingMetadata = chunk.candidates?.[0]?.groundingMetadata;
    yield { 
      text: chunk.text, 
      groundingChunks: groundingMetadata?.groundingChunks 
    };
  }
}

export async function generateFlashcards(topic: string) {
  const response = await ai.models.generateContent({
    model: tutorModel,
    contents: `Generate 5 educational flashcards for the topic: ${topic}. Return them as a JSON array of objects with 'front' and 'back' properties.`,
    config: {
      responseMimeType: "application/json",
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            front: { type: Type.STRING },
            back: { type: Type.STRING },
          },
          required: ["front", "back"],
        },
      },
    },
  });

  return JSON.parse(response.text);
}

export async function generateQuiz(topic: string) {
  const response = await ai.models.generateContent({
    model: tutorModel,
    contents: `Generate a 5-question multiple choice quiz for the topic: ${topic}. Return as a JSON array of objects with 'question', 'options' (array of 4 strings), and 'correctAnswer' (index 0-3).`,
    config: {
      responseMimeType: "application/json",
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            correctAnswer: { type: Type.INTEGER },
          },
          required: ["question", "options", "correctAnswer"],
        },
      },
    },
  });

  return JSON.parse(response.text);
}

export async function generateStudyPlan(goals: string, currentLevel: string) {
  const response = await ai.models.generateContent({
    model: tutorModel,
    contents: `Create a personalized study plan for a student with these goals: "${goals}" and current level: "${currentLevel}". Return as a JSON object with 'title', 'summary', and 'milestones' (array of objects with 'task' and 'duration').`,
    config: {
      responseMimeType: "application/json",
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                task: { type: Type.STRING },
                duration: { type: Type.STRING },
              },
              required: ["task", "duration"],
            },
          },
        },
        required: ["title", "summary", "milestones"],
      },
    },
  });

  return JSON.parse(response.text);
}

export async function summarizeNotes(notes: string) {
  const response = await ai.models.generateContent({
    model: tutorModel,
    contents: `Summarize the following educational notes into key takeaways and action items: "${notes}". Use Markdown formatting.`,
    config: {
        systemInstruction: "You are an expert academic summarizer. Create clear, concise, and structured summaries.",
    }
  });
  return response.text;
}

export async function generateEducationalImage(prompt: string) {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          text: `Create a high-quality, clear, and educational illustration or diagram of: ${prompt}. The style should be academic, clean, and professional, suitable for a textbook or educational presentation.`,
        },
      ],
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1",
      },
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
}

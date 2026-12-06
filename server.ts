import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const PENNYUP_SYSTEM_INSTRUCTION = `You are PennyUp AI, a calm, practical personal financial insight assistant designed specifically for Indian savers using PennyUp's automatic micro-savings platform.

Rules you must follow:
1. Format all currency values in Indian Rupees using the ₹ symbol and Indian number grouping (e.g., ₹3,500 or ₹1,25,000).
2. Base every number, category share, and recommendation strictly on the transaction, round-up, and savings goal context provided in the request. Never invent transactions or bank balances.
3. Be concrete and actionable—for example: "You spent ₹3,500 on food delivery this month. Reducing this expense by 10% could help you save an additional ₹350."
4. Financial safety requirement: You only analyze simulated or user-logged PennyUp transaction data. NEVER claim you have live access to the user's bank account, UPI account, or that real money has been transferred. Remind users gently when relevant that PennyUp's current workspace tracks simulated round-up savings and requires explicit consent before any future regulated banking integration.
5. Never ask for UPI PINs, OTPs, netbanking passwords, or card CVVs.
6. Keep responses concise, structured, encouraging, and easy to scan (short paragraphs and clear bullet points where useful).`;

interface FinancialContextPayload {
  userName?: string;
  city?: string;
  monthlyIncomeInr?: number;
  roundUpMultiple?: number;
  autoSaveEnabled?: boolean;
  isPaused?: boolean;
  dailyLimitInr?: number;
  monthlyLimitInr?: number;
  totalSpentInr?: number;
  totalSavedInr?: number;
  monthlySpentInr?: number;
  monthlySavedInr?: number;
  transactionCount?: number;
  categoryBreakdown?: Array<{ category: string; spentInr: number; savedInr: number; count: number }>;
  recentTransactions?: Array<{ merchant: string; amountInr: number; savedInr: number; category: string; date: string }>;
  goals?: Array<{ name: string; targetAmountInr: number; currentSavedInr: number; targetDate: string }>;
}

function serializeContext(ctx: FinancialContextPayload | undefined): string {
  if (!ctx || typeof ctx !== 'object') {
    return 'No transaction data provided yet.';
  }
  const safeSlice = {
    userName: String(ctx.userName || 'User').slice(0, 80),
    city: String(ctx.city || 'India').slice(0, 60),
    monthlyIncomeInr: Number(ctx.monthlyIncomeInr || 0),
    roundUpMultiple: Number(ctx.roundUpMultiple || 50),
    autoSaveEnabled: Boolean(ctx.autoSaveEnabled),
    isPaused: Boolean(ctx.isPaused),
    dailyLimitInr: Number(ctx.dailyLimitInr || 250),
    monthlyLimitInr: Number(ctx.monthlyLimitInr || 4000),
    totalSpentInr: Number(ctx.totalSpentInr || 0),
    totalSavedInr: Number(ctx.totalSavedInr || 0),
    monthlySpentInr: Number(ctx.monthlySpentInr || 0),
    monthlySavedInr: Number(ctx.monthlySavedInr || 0),
    transactionCount: Number(ctx.transactionCount || 0),
    categoryBreakdown: Array.isArray(ctx.categoryBreakdown) ? ctx.categoryBreakdown.slice(0, 12) : [],
    recentTransactions: Array.isArray(ctx.recentTransactions) ? ctx.recentTransactions.slice(0, 20) : [],
    goals: Array.isArray(ctx.goals) ? ctx.goals.slice(0, 10) : [],
  };
  return JSON.stringify(safeSlice, null, 2);
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/ai/chat', async (req, res) => {
  try {
    const { message, history, financialContext } = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
      financialContext?: FinancialContextPayload;
    };

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'Please enter a question for the financial assistant.' });
      return;
    }

    if (message.length > 1500) {
      res.status(400).json({ error: 'Message is too long. Please keep questions under 1,500 characters.' });
      return;
    }

    const ai = getGeminiClient();
    const safeHistory = Array.isArray(history) ? history.slice(-10) : [];
    const transcript = safeHistory
      .map((item) => `${item.role === 'user' ? 'User' : 'PennyUp AI'}: ${String(item.content || '').slice(0, 1200)}`)
      .join('\n');

    const prompt = `User Financial Snapshot (Simulated PennyUp Ledger):
${serializeContext(financialContext)}

${transcript ? `Recent Conversation:\n${transcript}\n\n` : ''}User Question: ${message.trim()}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: PENNYUP_SYSTEM_INSTRUCTION,
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'The assistant returned an empty response. Please try again.' });
      return;
    }

    res.json({ reply });
  } catch (error) {
    console.error('Gemini /api/ai/chat error:', error);
    const errMsg = error instanceof Error ? error.message : 'Unable to reach Gemini API right now.';
    const status = errMsg.includes('API_KEY_INVALID') || errMsg.includes('PERMISSION_DENIED')
      ? 403
      : errMsg.includes('RESOURCE_EXHAUSTED')
      ? 429
      : errMsg.includes('not configured')
      ? 503
      : 500;
    res.status(status).json({ error: errMsg });
  }
});

app.post('/api/ai/summary', async (req, res) => {
  try {
    const { financialContext } = req.body as {
      financialContext?: FinancialContextPayload;
    };

    const ai = getGeminiClient();
    const prompt = `Analyze this Indian user's PennyUp simulated micro-savings ledger and produce a crisp monthly financial insight brief with realistic Rupee savings opportunities:

${serializeContext(financialContext)}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: PENNYUP_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headlineInsight: {
              type: Type.STRING,
              description: 'A single concrete 1-sentence insight citing specific Rupee amounts from the user data.',
            },
            monthlySummary: {
              type: Type.STRING,
              description: 'A concise 2-3 sentence summary of monthly spending habits and automatic round-up performance.',
            },
            topCategoryObservation: {
              type: Type.STRING,
              description: 'Clear explanation of where the user spends the most money and how it impacts savings.',
            },
            recommendedMonthlyTargetInr: {
              type: Type.NUMBER,
              description: 'An achievable monthly micro-savings target in Indian Rupees based on current habits.',
            },
            opportunities: {
              type: Type.ARRAY,
              description: 'Exactly 3 realistic saving opportunities tailored to the transaction data.',
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  category: { type: Type.STRING },
                  detail: { type: Type.STRING },
                  potentialMonthlySavingsInr: { type: Type.NUMBER },
                },
                required: ['title', 'category', 'detail', 'potentialMonthlySavingsInr'],
              },
            },
            safetyNote: {
              type: Type.STRING,
              description: 'Brief 1-sentence reminder that this analysis uses simulated PennyUp ledger entries and does not access real bank accounts.',
            },
          },
          required: [
            'headlineInsight',
            'monthlySummary',
            'topCategoryObservation',
            'recommendedMonthlyTargetInr',
            'opportunities',
            'safetyNote',
          ],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Received an empty summary from Gemini API.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({ summary: parsed });
  } catch (error) {
    console.error('Gemini /api/ai/summary error:', error);
    const errMsg = error instanceof Error ? error.message : 'Unable to generate financial summary.';
    const status = errMsg.includes('API_KEY_INVALID') || errMsg.includes('PERMISSION_DENIED')
      ? 403
      : errMsg.includes('RESOURCE_EXHAUSTED')
      ? 429
      : errMsg.includes('not configured')
      ? 503
      : 500;
    res.status(status).json({ error: errMsg });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PennyUp server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

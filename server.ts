import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function parseDataUrl(dataUrl: unknown): { mimeType: string; data: string } | null {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mimeType = match[1];
  const data = match[2];
  if (!ALLOWED_IMAGE_MIME.has(mimeType)) return null;
  const estimatedBytes = Math.floor((data.length * 3) / 4);
  if (estimatedBytes > MAX_IMAGE_BYTES || estimatedBytes < 16) return null;
  return { mimeType, data };
}

function classifyGeminiError(err: unknown): {
  status: number;
  message: string;
  code: string;
  requiresPaidKey: boolean;
} {
  const raw = err instanceof Error ? err.message : String(err);
  const upper = raw.toUpperCase();
  const statusHint =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : 0;

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'The Gemini API key is not configured yet. Please check Settings > Secrets.',
      code: 'MISSING_API_KEY',
      requiresPaidKey: false,
    };
  }

  if (
    statusHint === 429 ||
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('QUOTA') ||
    upper.includes('BILLING') ||
    upper.includes('FREE_TIER') ||
    upper.includes('FREE TIER')
  ) {
    return {
      status: 429,
      message:
        'Gemini image generation and virtual try-on require a billing-enabled API key in Settings > Secrets. You can still use the AI Design Assistant, Inspiration Image Analysis, Interactive 5-Nail Editor, and Manual Overlay Try-On right now.',
      code: 'QUOTA_OR_PAID_REQUIRED',
      requiresPaidKey: true,
    };
  }

  if (statusHint === 403 || upper.includes('PERMISSION_DENIED') || upper.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'The configured Gemini API key could not access this model. Please verify your API key in Settings > Secrets.',
      code: 'PERMISSION_DENIED',
      requiresPaidKey: true,
    };
  }

  if (statusHint === 404 || upper.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: 'The requested Gemini model is currently unavailable. Please try again shortly.',
      code: 'MODEL_NOT_FOUND',
      requiresPaidKey: false,
    };
  }

  return {
    status: 502,
    message: 'Unable to complete the AI request right now. Please try again in a moment.',
    code: 'UPSTREAM_ERROR',
    requiresPaidKey: false,
  };
}

function safeString(value: unknown, maxLen = 600): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function safeStringArray(value: unknown, maxItems = 12, maxLen = 60): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function safeHex(value: unknown, fallback = '#F2C6CE'): string {
  if (typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// 1. AI Nail Design Image Generation (genuine Gemini image model)
app.post('/api/generate-nail-image', async (req: Request, res: Response) => {
  try {
    const prompt = safeString(req.body?.prompt, 1200);
    const shape = safeString(req.body?.shape, 40) || 'Almond';
    const length = safeString(req.body?.length, 40) || 'Medium';
    const finish = safeString(req.body?.finish, 40) || 'Glossy';
    const nailArt = safeStringArray(req.body?.nailArt, 10, 40);
    const baseColor = safeHex(req.body?.baseColor, '#F2C6CE');
    const tipColor = safeHex(req.body?.tipColor, '#C9A86A');
    const rawCount = Number(req.body?.variations);
    const variations = Number.isFinite(rawCount) ? Math.min(Math.max(Math.round(rawCount), 1), 4) : 1;

    if (!prompt && nailArt.length === 0) {
      res.status(400).json({ error: 'Please describe your nail design or select styling options.' });
      return;
    }

    const artText = nailArt.length > 0 ? nailArt.join(', ') : 'clean minimalist manicure';
    const baseDirective = [
      'Photorealistic luxury beauty editorial close-up photograph of a woman’s manicured hands displaying a bespoke manicure.',
      `Design concept: ${prompt || `${length} ${shape} nails with ${finish} finish and ${artText}.`}`,
      `Specifications: ${length} length, ${shape} nail shape, ${finish} finish, base colour ${baseColor}, accent/tip colour ${tipColor}, nail art styles: ${artText}.`,
      'Resting gracefully on soft warm cream travertine stone and blush silk fabric, diffused natural studio lighting, sharp focus on fingernails, realistic skin texture and cuticles, anatomically accurate hands with exactly five fingers per hand, no text, no logos, no watermarks.',
    ].join(' ');

    const variationAngles = [
      'Classic overhead editorial composition showcasing both hands softly overlapping.',
      'Gentle side-angle close-up highlighting light reflections and nail apex curve.',
      'Graceful angled pose focusing sharply on the ring, middle, and index nails.',
      'Soft portrait framing with warm diffused daylight highlighting texture and detail.',
    ];

    const images: Array<{ dataUrl: string; variationLabel: string }> = [];
    let firstError: ReturnType<typeof classifyGeminiError> | null = null;

    for (let i = 0; i < variations; i++) {
      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-3.1-flash-lite-image',
          input: `${baseDirective} Composition: ${variationAngles[i % variationAngles.length]}`,
          response_format: {
            type: 'image',
            aspect_ratio: '1:1',
          },
          store: false,
        });

        const img = interaction.output_image;
        if (img?.data) {
          const mimeType = img.mime_type || 'image/png';
          images.push({
            dataUrl: `data:${mimeType};base64,${img.data}`,
            variationLabel: `Variation ${i + 1}`,
          });
        }
      } catch (err) {
        if (!firstError) {
          firstError = classifyGeminiError(err);
        }
        if (firstError.requiresPaidKey || firstError.code === 'MISSING_API_KEY') {
          break;
        }
      }
    }

    if (images.length === 0) {
      const classified = firstError ?? {
        status: 502,
        message: 'No image was returned by the model. Please adjust your prompt and try again.',
        code: 'EMPTY_IMAGE',
        requiresPaidKey: false,
      };
      res.status(classified.status).json({
        error: classified.message,
        code: classified.code,
        requiresPaidKey: classified.requiresPaidKey,
      });
      return;
    }

    res.json({
      images,
      promptUsed: baseDirective,
      model: 'gemini-3.1-flash-lite-image',
    });
  } catch (err) {
    const classified = classifyGeminiError(err);
    res.status(classified.status).json({
      error: classified.message,
      code: classified.code,
      requiresPaidKey: classified.requiresPaidKey,
    });
  }
});

// 2. Virtual Nail Try-On (genuine Gemini image editing preserving original hand)
app.post('/api/virtual-try-on', async (req: Request, res: Response) => {
  try {
    const handImage = parseDataUrl(req.body?.handImage);
    if (!handImage) {
      res.status(400).json({
        error: 'Please upload a valid JPG, PNG, or WEBP hand photograph under 10 MB.',
      });
      return;
    }

    const designImage = req.body?.designImage ? parseDataUrl(req.body.designImage) : null;
    const shape = safeString(req.body?.shape, 40) || 'Almond';
    const length = safeString(req.body?.length, 40) || 'Medium';
    const finish = safeString(req.body?.finish, 40) || 'Glossy';
    const baseColor = safeHex(req.body?.baseColor, '#F2C6CE');
    const tipColor = safeHex(req.body?.tipColor, '#C9A86A');
    const nailArt = safeStringArray(req.body?.nailArt, 10, 40);
    const designDescription = safeString(req.body?.designDescription, 900);

    const artText = nailArt.length > 0 ? nailArt.join(', ') : 'polished clean finish';

    const editPrompt = [
      'Edit ONLY the fingernails in the first photograph (the user’s hand).',
      'CRITICAL PRESERVATION RULES: Keep the user’s exact hand, skin tone, wrinkles, pores, knuckles, rings, bracelets, clothing, finger positions, finger count, shadows, lighting direction, and background completely identical and untouched.',
      'Do NOT distort fingers, do NOT add or remove fingers, and do NOT alter the background or wrist.',
      `Apply a realistic salon-quality manicure strictly to the visible fingernails: ${length} length, ${shape} shape, ${finish} finish, base colour ${baseColor}, accent/tip colour ${tipColor}, nail art: ${artText}.`,
      designDescription ? `Additional design notes: ${designDescription}.` : '',
      designImage
        ? 'Transfer the nail art style, palette, finish, and details from the second reference nail design image accurately onto the fingernails in the first hand photograph.'
        : '',
      'Ensure natural nail curvature, realistic cuticle blending, and specular highlights matching the existing lighting of the hand photo.',
    ]
      .filter(Boolean)
      .join(' ');

    const inputBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [
      { type: 'image', mime_type: handImage.mimeType, data: handImage.data },
    ];

    if (designImage) {
      inputBlocks.push({
        type: 'image',
        mime_type: designImage.mimeType,
        data: designImage.data,
      });
    }

    inputBlocks.push({ type: 'text', text: editPrompt });

    const interaction = await ai.interactions.create({
      model: 'gemini-3.1-flash-lite-image',
      input: inputBlocks,
      response_format: {
        type: 'image',
      },
      store: false,
    });

    const edited = interaction.output_image;
    if (!edited?.data) {
      res.status(502).json({
        error:
          'The AI image editor could not produce an updated try-on photo that preserved your hand cleanly. Try a well-lit photo with fingers gently spread on a plain background.',
        code: 'NO_OUTPUT_IMAGE',
        requiresPaidKey: false,
      });
      return;
    }

    res.json({
      resultImage: `data:${edited.mime_type || 'image/png'};base64,${edited.data}`,
      model: 'gemini-3.1-flash-lite-image',
    });
  } catch (err) {
    const classified = classifyGeminiError(err);
    res.status(classified.status).json({
      error: classified.message,
      code: classified.code,
      requiresPaidKey: classified.requiresPaidKey,
    });
  }
});

// 3. Inspiration Image Analysis (Gemini Helium multimodal JSON analysis)
app.post('/api/analyze-inspiration', async (req: Request, res: Response) => {
  try {
    const parsedImage = parseDataUrl(req.body?.image);
    if (!parsedImage) {
      res.status(400).json({
        error: 'Please upload a valid JPG, PNG, or WEBP inspiration image under 10 MB.',
      });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a master editorial nail designer and colourist. Analyse uploaded nail inspiration photographs accurately and extract structured styling details.',
      input: [
        {
          type: 'image',
          mime_type: parsedImage.mimeType,
          data: parsedImage.data,
        },
        {
          type: 'text',
          text:
            'Analyse the nails visible in this inspiration photo. Identify the nail shape, length, finish, primary and accent hex colours, visible colour palette with descriptive names, nail art techniques, decorative details (pearls, foils, rhinestones, 3D textures, lines, etc.), a concise editorial description, and a detailed image-generation prompt to recreate this manicure.',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            shape: {
              type: 'string',
              enum: ['Almond', 'Square', 'Coffin', 'Oval', 'Stiletto', 'Round', 'Squoval'],
            },
            length: {
              type: 'string',
              enum: ['Extra Short', 'Short', 'Medium', 'Long', 'Extra Long'],
            },
            finish: {
              type: 'string',
              enum: ['Glossy', 'Matte', 'Chrome', 'Glitter', 'Cat Eye', 'Metallic', 'Velvet'],
            },
            primaryColor: { type: 'string' },
            accentColor: { type: 'string' },
            colors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  hex: { type: 'string' },
                },
                required: ['name', 'hex'],
              },
            },
            nailArt: {
              type: 'array',
              items: {
                type: 'string',
                enum: [
                  'French Tips',
                  'Ombré',
                  'Floral',
                  'Marble',
                  'Rhinestones',
                  '3D Art',
                  'Abstract',
                  'Minimalist',
                  'Animal Print',
                  'Geometric',
                ],
              },
            },
            decorativeDetails: {
              type: 'array',
              items: { type: 'string' },
            },
            description: { type: 'string' },
            recreationPrompt: { type: 'string' },
          },
          required: [
            'title',
            'shape',
            'length',
            'finish',
            'primaryColor',
            'accentColor',
            'colors',
            'nailArt',
            'decorativeDetails',
            'description',
            'recreationPrompt',
          ],
        },
      },
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const jsonText = interaction.output_text?.trim();
    if (!jsonText) {
      res.status(502).json({ error: 'Could not analyse the inspiration image. Please try another photo.' });
      return;
    }

    const analysis = JSON.parse(jsonText);
    res.json({ analysis });
  } catch (err) {
    const classified = classifyGeminiError(err);
    res.status(classified.status).json({
      error: classified.message,
      code: classified.code,
      requiresPaidKey: classified.requiresPaidKey,
    });
  }
});

// 4. Conversational AI Nail Design Assistant (remembers current design settings)
app.post('/api/assistant', async (req: Request, res: Response) => {
  try {
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const currentSettings = req.body?.currentSettings && typeof req.body.currentSettings === 'object'
      ? req.body.currentSettings
      : {};

    const cleanHistory = rawMessages
      .filter(
        (m: unknown): m is { role: 'user' | 'assistant'; content: string } =>
          typeof m === 'object' &&
          m !== null &&
          ('role' in m && ((m as { role: string }).role === 'user' || (m as { role: string }).role === 'assistant')) &&
          'content' in m &&
          typeof (m as { content: unknown }).content === 'string'
      )
      .slice(-12)
      .map((m: { role: 'user' | 'assistant'; content: string }) => ({
        role: m.role,
        content: m.content.trim().slice(0, 1000),
      }))
      .filter((m: { role: 'user' | 'assistant'; content: string }) => m.content.length > 0);

    if (cleanHistory.length === 0) {
      res.status(400).json({ error: 'Please send a message to the design assistant.' });
      return;
    }

    const contextSummary = [
      `Shape: ${safeString(currentSettings.shape, 40) || 'Almond'}`,
      `Length: ${safeString(currentSettings.length, 40) || 'Medium'}`,
      `Finish: ${safeString(currentSettings.finish, 40) || 'Glossy'}`,
      `Base Colour: ${safeHex(currentSettings.baseColor, '#F2C6CE')}`,
      `Accent / Tip Colour: ${safeHex(currentSettings.tipColor, '#C9A86A')}`,
      `Nail Art: ${safeStringArray(currentSettings.nailArt, 10, 40).join(', ') || 'None yet'}`,
      currentSettings.prompt ? `Current Prompt: ${safeString(currentSettings.prompt, 400)}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const transcript = cleanHistory
      .map((m: { role: 'user' | 'assistant'; content: string }) =>
        `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`
      )
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: [
        'You are the NailBoss AI Design Assistant — an expert editorial manicurist, colour theorist, and creative nail stylist.',
        'Help users invent, refine, and customise bespoke nail designs.',
        'Always stay aware of the user’s CURRENT studio settings provided below and build on them naturally.',
        'Give warm, concise, practical styling advice (2–4 sentences in reply), recommend harmonious hex colour palettes, nail shapes, lengths, finishes, and nail art techniques, and always synthesize a crisp ready-to-generate `recommendedPrompt`.',
        'Never talk about bookings, prices, salons, or technicians — focus purely on creative nail design.',
      ].join(' '),
      input: `CURRENT DESIGN SETTINGS: ${contextSummary}\n\nCONVERSATION:\n${transcript}\n\nRespond to the user’s latest message as JSON.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            recommendedPrompt: { type: 'string' },
            suggestedSettings: {
              type: 'object',
              properties: {
                shape: {
                  type: 'string',
                  enum: ['Almond', 'Square', 'Coffin', 'Oval', 'Stiletto', 'Round', 'Squoval'],
                },
                length: {
                  type: 'string',
                  enum: ['Extra Short', 'Short', 'Medium', 'Long', 'Extra Long'],
                },
                finish: {
                  type: 'string',
                  enum: ['Glossy', 'Matte', 'Chrome', 'Glitter', 'Cat Eye', 'Metallic', 'Velvet'],
                },
                baseColor: { type: 'string' },
                tipColor: { type: 'string' },
                nailArt: {
                  type: 'array',
                  items: {
                    type: 'string',
                    enum: [
                      'French Tips',
                      'Ombré',
                      'Floral',
                      'Marble',
                      'Rhinestones',
                      '3D Art',
                      'Abstract',
                      'Minimalist',
                      'Animal Print',
                      'Geometric',
                    ],
                  },
                },
              },
              required: ['shape', 'length', 'finish', 'baseColor', 'tipColor', 'nailArt'],
            },
            palette: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  hex: { type: 'string' },
                },
                required: ['name', 'hex'],
              },
            },
            quickPrompts: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['reply', 'recommendedPrompt', 'suggestedSettings', 'palette', 'quickPrompts'],
        },
      },
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const jsonText = interaction.output_text?.trim();
    if (!jsonText) {
      res.status(502).json({ error: 'The assistant did not return a response. Please try again.' });
      return;
    }

    res.json(JSON.parse(jsonText));
  } catch (err) {
    const classified = classifyGeminiError(err);
    res.status(classified.status).json({
      error: classified.message,
      code: classified.code,
      requiresPaidKey: classified.requiresPaidKey,
    });
  }
});

// 5. Refine prompt from design tweaks or custom 5-nail studio configuration
app.post('/api/refine-prompt', async (req: Request, res: Response) => {
  try {
    const description = safeString(req.body?.description, 1500);
    if (!description) {
      res.status(400).json({ error: 'Please provide design details to refine.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Rewrite nail design specifications into a vivid, concise, editorial photography prompt suitable for realistic nail image generation. Return only the prompt sentence(s), no markdown or preamble.',
      input: `Refine this nail design into a cohesive photorealistic prompt:\n${description}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });

    const refinedPrompt = interaction.output_text?.trim() || description;
    res.json({ refinedPrompt });
  } catch (err) {
    const classified = classifyGeminiError(err);
    res.status(classified.status).json({
      error: classified.message,
      code: classified.code,
      requiresPaidKey: classified.requiresPaidKey,
    });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const srcAssets = path.resolve(distDir, 'src/assets');
    if (fs.existsSync(srcAssets)) {
      app.use('/src/assets', express.static(srcAssets));
    }
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (indexFile.startsWith(distDir + path.sep) && fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NailBoss AI Design Studio running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

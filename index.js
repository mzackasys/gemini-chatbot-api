import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import {
    GoogleGenAI
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const ai = new GoogleGenAI({
    apiKey: process.env.API_KEY
});

const GEMINI_MODEL = "gemini-2.5-flash";

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => console.log(`Server ready on http://localhost:${PORT}`));

function extractText(resp) {
    try {
        const text =
            resp?.response?.candidates?.[0]?.content?.parts?.[0]?.text ??
            resp?.candidates?.[0]?.content?.parts?.[0]?.text ??
            resp?.response?.candidates?.[0]?.content?.text;

        if (!text) {
            return JSON.stringify(resp, null, 2);
        }

        // Format text untuk readability yang lebih baik
        return formatText(text);
    } catch (err) {
        console.error("Error extracting text:", err);
        return JSON.stringify(resp, null, 2);
    }
}

function formatText(text) {
    // Bersihkan dan format text dari Gemini
    let formatted = text
        .trim()
        // Pastikan line breaks bekerja dengan baik
        .replace(/\n\n+/g, '\n\n')
        // Tambahkan line breaks untuk readability yang lebih baik
        .replace(/([.!?])\s+/g, '$1\n\n')
        // Format list items
        .replace(/^[-*]\s+/gm, '• ')
        // Format numbered lists
        .replace(/^(\d+)\.\s+/gm, '$1. ')
        // Format code blocks
        .replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
            return `\n<pre><code>${code.trim()}</code></pre>\n`;
        })
        // Format inline code
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        // Format bold text
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        // Format italic text
        .replace(/\*([^*]+)\*/g, '<em>$1</em>')
        // Format quotes
        .replace(/^>\s+(.+)$/gm, '<blockquote>$1</blockquote>')
        // Tambahkan paragraph breaks untuk teks panjang
        .replace(/([.!?])\n\n([A-Z])/g, '$1\n\n<p>$2')
        .replace(/([.!?])\n\n([A-Z])/g, '$1\n\n<p>$2')
        // Tutup paragraph tags
        .replace(/([.!?])\n\n/g, '$1</p>\n\n<p>')
        // Bersihkan paragraph tags yang tidak perlu
        .replace(/<p>\s*<\/p>/g, '')
        .replace(/^<p>/, '')
        .replace(/<\/p>$/, '');

    // Tambahkan line breaks untuk readability
    formatted = formatted
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .join('\n');

    return formatted;
}

app.post('/api/chat', async (req, res) => {
    try {
        const {
            messages
        } = req.body;
        if (!Array.isArray(messages)) throw new Error("messages must be an array");

        const contents = messages.map(msg => ({
            role: msg.role,
            parts: [{
                text: msg.content
            }]
        }));

        const resp = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents
        });

        res.json({
            result: extractText(resp)
        });
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});
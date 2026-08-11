import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Load .env.local
dotenv.config({ path: '.env.local' });

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
    console.error('GEMINI_API_KEY is not defined in .env.local');
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

async function uploadFile(filePath: string) {
    console.log(`Uploading ${filePath}...`);
    const uploadResult = await ai.files.upload({
        file: filePath,
        mimeType: 'application/pdf',
    });
    console.log(`Uploaded ${filePath} as: ${uploadResult.name} (URI: ${uploadResult.uri})`);
    return { name: uploadResult.name, uri: uploadResult.uri };
}

async function main() {
    const files = [
        "D&D 5ta Edición, Manual del Jugador.pdf",
        "D&D 5ta Edición, Manual de Monstruos.pdf",
        "D&D 5ta Edición, Manual del Dungeon Master.pdf",
        "D&D 5ta Edición, Campaña La mina perdida de Phandelver.pdf"
    ];

    const results: Record<string, any> = {};
    for (const file of files) {
        if (fs.existsSync(file)) {
            const res = await uploadFile(file);
            results[file] = res;
        } else {
            console.error(`File not found: ${file}`);
        }
    }

    // Save to a json file that the app can read
    fs.writeFileSync('lib/gemini-files.json', JSON.stringify(results, null, 2));
    console.log("Saved to lib/gemini-files.json");
}

main().catch(console.error);

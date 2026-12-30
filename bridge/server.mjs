#!/usr/bin/env node
/**
 * LensP V0.2 Local Code Bridge Server
 * Connects the LensP Chrome Extension to your local project directory safely on 127.0.0.1:4173.
 * Usage: node bridge/server.mjs [target-project-dir]
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.LENSP_BRIDGE_PORT || 4173);
const WORKSPACE = path.resolve(process.argv[2] || process.cwd());
const ALLOWED_EXTS = new Set(['.tsx', '.ts', '.jsx', '.js', '.css', '.html', '.json']);
const undoStack = [];

function listProjectFiles(dir, relBase = '') {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') {
      continue;
    }
    const full = path.join(dir, entry.name);
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      results.push(...listProjectFiles(full, rel));
    } else if (ALLOWED_EXTS.has(path.extname(entry.name))) {
      results.push(rel);
    }
  }
  return results.slice(0, 60);
}

function safeResolve(relPath) {
  const resolved = path.resolve(WORKSPACE, relPath);
  if (resolved !== WORKSPACE && !resolved.startsWith(WORKSPACE + path.sep)) {
    throw new Error('Path outside workspace is not allowed');
  }
  return resolved;
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > 15 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

async function callAiForCodePatch(aiConfig, filePath, currentCode, userPrompt) {
  const systemPrompt = [
    'You are LensP Local Code Agent.',
    `You are editing the file "${filePath}" in a React + Vite + Tailwind project.`,
    'Return ONLY the complete updated file content wrapped in a single fenced code block (```tsx ... ``` or ```css ... ```).',
    'Preserve existing structure, imports, and functionality while applying the user request cleanly and faithfully.',
  ].join('\n');

  const prompt = [
    `Current content of \`${filePath}\`:`,
    '```',
    currentCode,
    '```',
    '',
    'User request:',
    userPrompt,
  ].join('\n');

  const { provider, model, apiKey, customEndpoint } = aiConfig;
  let text = '';

  if (provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      }),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || `Gemini API error (${r.status})`);
    text = (d.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  } else if (provider === 'claude') {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        system: systemPrompt,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || `Claude API error (${r.status})`);
    text = (d.content || []).map((c) => c.text || '').join('');
  } else {
    const endpointMap = {
      openai: 'https://api.openai.com/v1/chat/completions',
      deepseek: 'https://api.deepseek.com/chat/completions',
      grok: 'https://api.x.ai/v1/chat/completions',
      qwen: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions',
      openrouter: 'https://openrouter.ai/api/v1/chat/completions',
      custom: customEndpoint || 'https://openrouter.ai/api/v1/chat/completions',
    };
    const r = await fetch(endpointMap[provider] || endpointMap.openrouter, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
      }),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || `AI API error (${r.status})`);
    text = d.choices?.[0]?.message?.content || '';
  }

  const fenceMatch = text.match(/```[a-zA-Z0-9_-]*\n([\s\S]*?)```/);
  if (!fenceMatch || !fenceMatch[1]?.trim()) {
    throw new Error('AI không trả về khối code hợp lệ để ghi vào file.');
  }
  return fenceMatch[1].trim() + '\n';
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 200, { ok: true });
    return;
  }

  const urlObj = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);

  try {
    if (req.method === 'GET' && urlObj.pathname === '/health') {
      sendJson(res, 200, {
        ok: true,
        version: '0.2.0',
        workspace: WORKSPACE,
        projectName: path.basename(WORKSPACE),
        files: listProjectFiles(WORKSPACE),
      });
      return;
    }

    if (req.method === 'GET' && urlObj.pathname === '/file') {
      const relPath = urlObj.searchParams.get('path') || 'src/App.tsx';
      const full = safeResolve(relPath);
      if (!fs.existsSync(full)) {
        sendJson(res, 404, { ok: false, error: `Không tìm thấy file ${relPath}` });
        return;
      }
      sendJson(res, 200, {
        ok: true,
        filePath: relPath,
        content: fs.readFileSync(full, 'utf8'),
      });
      return;
    }

    if (req.method === 'POST' && urlObj.pathname === '/write-file') {
      const body = await readBody(req);
      const relPath = body.filePath || 'src/App.tsx';
      const content = String(body.content || '');
      if (!content.trim()) {
        sendJson(res, 400, { ok: false, error: 'Nội dung file trống.' });
        return;
      }
      const full = safeResolve(relPath);
      const previous = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
      undoStack.push({ filePath: relPath, previous });
      if (undoStack.length > 20) undoStack.shift();

      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content, 'utf8');
      console.log(`[LensP Bridge] Updated ${relPath} (${content.length} chars)`);
      sendJson(res, 200, {
        ok: true,
        modifiedFiles: [relPath],
        summary: `Đã ghi trực tiếp vào ${relPath} — trang web sẽ tự động cập nhật!`,
      });
      return;
    }

    if (req.method === 'POST' && urlObj.pathname === '/save-image') {
      const body = await readBody(req);
      const dataUrl = String(body.dataUrl || '');
      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
      if (!match) {
        sendJson(res, 400, { ok: false, error: 'Định dạng ảnh không hỗ trợ lưu cục bộ.' });
        return;
      }
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const safeName = (body.filename || `lensp-${Date.now()}.${ext}`).replace(/[^a-zA-Z0-9._-]/g, '_');
      const relPath = `public/lensp-assets/${safeName}`;
      const full = safeResolve(relPath);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, Buffer.from(match[2], 'base64'));
      const publicUrl = `/lensp-assets/${safeName}`;
      console.log(`[LensP Bridge] Saved image to ${relPath}`);
      sendJson(res, 200, {
        ok: true,
        filePath: relPath,
        publicUrl,
        summary: `Đã lưu ảnh vào ${relPath}`,
      });
      return;
    }

    if (req.method === 'POST' && urlObj.pathname === '/undo') {
      const last = undoStack.pop();
      if (!last) {
        sendJson(res, 400, { ok: false, error: 'Không có thay đổi file nào để hoàn tác.' });
        return;
      }
      const full = safeResolve(last.filePath);
      if (last.previous === null) {
        if (fs.existsSync(full)) fs.unlinkSync(full);
      } else {
        fs.writeFileSync(full, last.previous, 'utf8');
      }
      console.log(`[LensP Bridge] Reverted ${last.filePath}`);
      sendJson(res, 200, {
        ok: true,
        modifiedFiles: [last.filePath],
        summary: `Đã hoàn tác file ${last.filePath}`,
      });
      return;
    }

    if (req.method === 'POST' && urlObj.pathname === '/apply-prompt') {
      const body = await readBody(req);
      const relPath = body.targetFile || 'src/App.tsx';
      const full = safeResolve(relPath);
      if (!fs.existsSync(full)) {
        sendJson(res, 404, { ok: false, error: `Không tìm thấy file ${relPath}` });
        return;
      }
      const currentCode = fs.readFileSync(full, 'utf8');
      const updatedCode = await callAiForCodePatch(body.aiConfig, relPath, currentCode, body.prompt);
      undoStack.push({ filePath: relPath, previous: currentCode });
      if (undoStack.length > 20) undoStack.shift();
      fs.writeFileSync(full, updatedCode, 'utf8');
      console.log(`[LensP Bridge] AI patched ${relPath}`);
      sendJson(res, 200, {
        ok: true,
        modifiedFiles: [relPath],
        summary: `AI đã sửa trực tiếp file ${relPath} — trình duyệt đang tự tải lại!`,
      });
      return;
    }

    sendJson(res, 404, { ok: false, error: 'Not found' });
  } catch (err) {
    sendJson(res, 500, {
      ok: false,
      error: err instanceof Error ? err.message : 'Bridge error',
    });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[LensP V0.2 Bridge] Ready on http://127.0.0.1:${PORT}`);
  console.log(`[LensP V0.2 Bridge] Connected workspace: ${WORKSPACE}`);
});

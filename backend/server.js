import express from "express";
import pg from "pg";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHmac } from "node:crypto";
import { promisify } from "node:util";
import { readFile, mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sampleProducts } from "../product-data.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const uploadDir = process.env.UPLOAD_DIR || path.join(root, "uploads");
const port = Number(process.env.PORT || 8000);
const secret = process.env.SESSION_SECRET || "local-development-secret-please-change-32-chars";
const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const app = express();
const scrypt = promisify(scryptCallback);
const categories = ["Ropa", "Abrigos", "Camisetas", "Pantalones", "Vestidos", "Calzado", "Bolsos", "Accesorios"];
const conditions = ["Como nuevo", "Muy buen estado", "Buen estado", "Estado aceptable"];
const mimeExtensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

app.disable("x-powered-by");
app.use(express.json({ limit: "8mb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' data: https://images.unsplash.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; script-src 'self'; connect-src 'self'; base-uri 'self'; frame-ancestors 'none'");
  next();
});

const api = (pathName, ...handlers) => app.get(`/api${pathName}`, ...handlers.map(asyncRoute));
const post = (pathName, ...handlers) => app.post(`/api${pathName}`, ...handlers.map(asyncRoute));
const patch = (pathName, ...handlers) => app.patch(`/api${pathName}`, ...handlers.map(asyncRoute));
const del = (pathName, ...handlers) => app.delete(`/api${pathName}`, ...handlers.map(asyncRoute));
function asyncRoute(handler) { return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next); }
function fail(status, code, message) { const error = new Error(message); error.status = status; error.code = code; return error; }
function cookieMap(req) { return Object.fromEntries((req.headers.cookie || "").split(";").map((part) => part.trim()).filter(Boolean).map((part) => { const i = part.indexOf("="); return [part.slice(0, i), decodeURIComponent(part.slice(i + 1))]; })); }
function sign(payload) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 14 })).toString("base64url");
  return `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`;
}
function verify(token) {
  const [body, signature] = String(token || "").split(".");
  if (!body || !signature) return null;
  const actual = Buffer.from(signature);
  const expected = Buffer.from(createHmac("sha256", secret).update(body).digest("base64url"));
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try { const payload = JSON.parse(Buffer.from(body, "base64url").toString()); return payload.exp > Date.now() / 1000 ? payload : null; } catch { return null; }
}
function setSession(res, userId) {
  const token = sign({ sub: String(userId) });
  res.cookie("revive_session", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.FORCE_HTTPS === "true", path: "/", maxAge: 14 * 24 * 60 * 60 * 1000 });
}
function clearSession(res) { res.clearCookie("revive_session", { httpOnly: true, sameSite: "lax", path: "/" }); }
async function optionalAuth(req, _res, next) {
  const token = verify(cookieMap(req).revive_session);
  if (token) {
    const result = await pool.query("SELECT id, email, username, display_name, city FROM users WHERE id=$1 AND is_active=TRUE", [token.sub]);
    req.user = result.rows[0] || null;
  }
  next();
}
async function requireAuth(req, res, next) {
  try { await optionalAuth(req, res, () => {}); } catch (error) { return next(error); }
  if (!req.user) return next(fail(401, "AUTH_REQUIRED", "Inicia sesión para continuar."));
  next();
}
function publicUser(row) {
  return { id: String(row.id), username: row.username, displayName: row.display_name, city: row.city || "España", contactable: row.is_active !== false };
}
function normalizeListing(row) {
  return {
    id: String(row.id), title: row.title, brand: row.brand || "Sin marca", category: row.category,
    price: Number(row.price), condition: row.condition, size: row.size || "Única", seller: row.display_name || row.username || "armario_revive",
    city: row.city || "España", date: new Date(row.published_at || row.created_at).toISOString().slice(0, 10),
    image: row.image_url || "", description: row.description || "", ownerId: String(row.owner_id), contactable: row.owner_active !== false,
    isFavorite: Boolean(row.is_favorite),
  };
}
function listingSelect(where = "", extraColumns = "") {
  return `SELECT l.id,l.owner_id,l.title,l.brand,l.category,l.price,l.condition,l.size,l.description,l.city,l.created_at,l.published_at,
      u.username,u.display_name,u.is_active AS owner_active,
      (SELECT li.image_url FROM listing_images li WHERE li.listing_id=l.id ORDER BY li.position LIMIT 1) AS image_url${extraColumns ? `, ${extraColumns}` : ""}
    FROM listings l JOIN users u ON u.id=l.owner_id ${where}`;
}
function safeText(value, maxLength, field) {
  const text = String(value ?? "").trim();
  if (!text || text.length > maxLength) throw fail(400, "INVALID_FIELD", `${field}: valor requerido, máximo ${maxLength} caracteres.`);
  return text;
}
function parseImage(dataUrl) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ""));
  if (!match) throw fail(400, "INVALID_IMAGE", "La foto debe ser JPEG, PNG o WebP.");
  const buffer = Buffer.from(match[2], "base64");
  if (!buffer.length || buffer.length > 5 * 1024 * 1024) throw fail(413, "IMAGE_TOO_LARGE", "La imagen debe pesar menos de 5 MB una vez optimizada.");
  const valid = match[1] === "image/jpeg" ? buffer[0] === 0xff && buffer[1] === 0xd8
    : match[1] === "image/png" ? buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
      : buffer.subarray(0, 4).toString() === "RIFF" && buffer.subarray(8, 12).toString() === "WEBP";
  if (!valid) throw fail(400, "INVALID_IMAGE", "El contenido del archivo no coincide con su formato.");
  return { buffer, extension: mimeExtensions[match[1]] };
}
async function passwordHash(password) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64url")}$${Buffer.from(key).toString("base64url")}`;
}
async function passwordMatches(password, stored) {
  try {
    const [algorithm, salt, expected] = stored.split("$");
    if (algorithm !== "scrypt") return false;
    const actual = Buffer.from(await scrypt(password, Buffer.from(salt, "base64url"), 64));
    const target = Buffer.from(expected, "base64url");
    return actual.length === target.length && timingSafeEqual(actual, target);
  } catch { return false; }
}
async function estimatePrice(category) {
  if (!categories.includes(category)) return { available: false, reason: "Selecciona una categoría válida." };
  const result = await pool.query(`SELECT count(*)::int AS count,
      percentile_cont(0.25) WITHIN GROUP (ORDER BY price) AS low,
      percentile_cont(0.5) WITHIN GROUP (ORDER BY price) AS median,
      percentile_cont(0.75) WITHIN GROUP (ORDER BY price) AS high
    FROM listings l JOIN users u ON u.id=l.owner_id
    WHERE l.category=$1 AND l.status='published' AND l.deleted_at IS NULL AND u.is_active=TRUE`, [category]);
  const row = result.rows[0];
  if (row.count < 3) return { available: false, reason: "Aún hay pocos artículos comparables para orientar el precio.", comparableCount: row.count };
  return { available: true, min: Math.floor(Number(row.low)), recommended: Math.round(Number(row.median)), max: Math.ceil(Number(row.high)), currency: "EUR", comparableCount: row.count, basis: "Precios publicados en Revive shop" };
}
async function recognizeImage(imageDataUrl, category) {
  if (!process.env.OPENAI_API_KEY) return { available: false, reason: "La detección automática no está configurada. Puedes completar la ficha manualmente." };
  const schema = {
    type: "object", additionalProperties: false, required: ["title", "brand", "category", "size", "condition", "description"],
    properties: {
      title: { type: "string" }, brand: { type: "string" }, category: { type: "string", enum: categories },
      size: { type: "string" }, condition: { type: "string", enum: conditions }, description: { type: "string" },
    },
  };
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_VISION_MODEL || "gpt-4.1-mini",
      instructions: "Analiza la foto de una prenda o accesorio de segunda mano. No inventes marca, talla, material ni defectos. Si no puedes determinar la marca, escribe 'Sin marca / por confirmar'. La descripción debe limitarse a lo visible y señalar dudas. Devuelve todos los textos en español.",
      input: [{ role: "user", content: [{ type: "input_text", text: `Propón una ficha editable para este artículo. La categoría elegida por la persona es ${category || "sin especificar"}; úsala si concuerda con la foto.` }, { type: "input_image", image_url: imageDataUrl, detail: "high" }] }],
      text: { format: { type: "json_schema", name: "revive_listing", strict: true, schema } },
    }),
    signal: AbortSignal.timeout(45000),
  });
  const payload = await response.json();
  if (!response.ok) throw fail(502, "VISION_PROVIDER_ERROR", payload.error?.message || "El proveedor de reconocimiento no está disponible.");
  const text = payload.output?.flatMap((item) => item.content || []).find((item) => item.type === "output_text")?.text;
  if (!text) throw fail(502, "VISION_EMPTY_RESPONSE", "No se recibieron sugerencias de la imagen.");
  const suggestion = JSON.parse(text);
  return { available: true, suggestion, priceEstimate: await estimatePrice(suggestion.category), notice: "Sugerencias generadas por IA. Revisa y corrige todos los campos antes de publicar." };
}

app.use(optionalAuth);
app.use("/uploads", express.static(uploadDir, { fallthrough: false, maxAge: "1d", immutable: true }));

api("/health", async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok", database: "connected" });
});
api("/auth/me", async (req, res) => res.json({ user: req.user ? publicUser(req.user) : null }));
post("/auth/register", async (req, res) => {
  const email = safeText(req.body.email, 320, "Correo").toLowerCase();
  const username = safeText(req.body.username, 40, "Usuario").toLowerCase().replace(/[^a-z0-9._-]/g, "");
  const displayName = safeText(req.body.displayName || username, 80, "Nombre");
  const city = String(req.body.city || "España").trim().slice(0, 80);
  const password = String(req.body.password || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail(400, "INVALID_EMAIL", "Introduce un correo válido.");
  if (username.length < 3) throw fail(400, "INVALID_USERNAME", "El usuario debe tener al menos 3 caracteres.");
  if (password.length < 10) throw fail(400, "WEAK_PASSWORD", "La contraseña debe tener al menos 10 caracteres.");
  const result = await pool.query("INSERT INTO users(email,username,password_hash,display_name,city) VALUES($1,$2,$3,$4,$5) RETURNING id,email,username,display_name,city,is_active", [email, username, await passwordHash(password), displayName, city]);
  setSession(res, result.rows[0].id);
  res.status(201).json({ user: publicUser(result.rows[0]) });
});
post("/auth/login", async (req, res) => {
  const email = safeText(req.body.email, 320, "Correo").toLowerCase();
  const password = String(req.body.password || "");
  const result = await pool.query("SELECT id,email,username,password_hash,display_name,city,is_active FROM users WHERE lower(email)=$1", [email]);
  const user = result.rows[0];
  if (!user || !user.is_active || !(await passwordMatches(password, user.password_hash))) throw fail(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos.");
  setSession(res, user.id);
  res.json({ user: publicUser(user) });
});
post("/auth/logout", async (_req, res) => { clearSession(res); res.json({ ok: true }); });

api("/listings", async (req, res) => {
  const values = [];
  const conditionsSql = ["l.status='published'", "l.deleted_at IS NULL"];
  if (req.query.category && req.query.category !== "Todo") { values.push(req.query.category); conditionsSql.push(`l.category=$${values.length}`); }
  if (req.query.q) { values.push(`%${String(req.query.q).slice(0, 100)}%`); conditionsSql.push(`(l.title ILIKE $${values.length} OR coalesce(l.brand,'') ILIKE $${values.length} OR l.description ILIKE $${values.length} OR l.size ILIKE $${values.length} OR coalesce(l.city,'') ILIKE $${values.length})`); }
  if (req.query.maxPrice && Number.isFinite(Number(req.query.maxPrice))) { values.push(Number(req.query.maxPrice)); conditionsSql.push(`l.price <= $${values.length}`); }
  let order = "l.published_at DESC NULLS LAST, l.id DESC";
  if (req.query.sort === "price-asc") order = "l.price ASC, l.id DESC";
  if (req.query.sort === "price-desc") order = "l.price DESC, l.id DESC";
  const favoriteSelect = req.user ? "EXISTS(SELECT 1 FROM favorites f WHERE f.user_id=$" + (values.length + 1) + " AND f.listing_id=l.id) AS is_favorite" : "FALSE AS is_favorite";
  if (req.user) values.push(req.user.id);
  const result = await pool.query(`${listingSelect(`WHERE ${conditionsSql.join(" AND ")}`, favoriteSelect)} ORDER BY ${order} LIMIT 100`, values);
  res.json({ listings: result.rows.map(normalizeListing) });
});
api("/listings/:id", async (req, res) => {
  const values = [req.params.id];
  let favorite = "FALSE AS is_favorite";
  if (req.user) { values.push(req.user.id); favorite = `EXISTS(SELECT 1 FROM favorites f WHERE f.user_id=$2 AND f.listing_id=l.id) AS is_favorite`; }
  const result = await pool.query(`${listingSelect("WHERE l.id=$1 AND l.status='published' AND l.deleted_at IS NULL", favorite)} LIMIT 1`, values);
  if (!result.rows[0]) throw fail(404, "LISTING_NOT_FOUND", "No encontramos ese anuncio.");
  res.json({ listing: normalizeListing(result.rows[0]) });
});
post("/listings", requireAuth, async (req, res) => {
  const title = safeText(req.body.title, 120, "Título");
  const category = safeText(req.body.category, 30, "Categoría");
  const condition = safeText(req.body.condition, 40, "Estado");
  const size = safeText(req.body.size || "Única", 20, "Talla");
  const description = String(req.body.description || "").trim().slice(0, 4000);
  const price = Number(req.body.price);
  if (!categories.includes(category)) throw fail(400, "INVALID_CATEGORY", "Selecciona una categoría válida.");
  if (!conditions.includes(condition)) throw fail(400, "INVALID_CONDITION", "Selecciona un estado válido.");
  if (!Number.isFinite(price) || price <= 0 || price > 100000) throw fail(400, "INVALID_PRICE", "El precio debe ser mayor que 0 €.");
  const image = parseImage(req.body.imageDataUrl);
  await mkdir(uploadDir, { recursive: true });
  const fileName = `${randomBytes(18).toString("hex")}.${image.extension}`;
  await writeFile(path.join(uploadDir, fileName), image.buffer, { flag: "wx" });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const listing = await client.query(`INSERT INTO listings(owner_id,title,brand,category,description,condition,size,price,city,status,published_at)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'published',NOW()) RETURNING *`, [req.user.id, title, String(req.body.brand || "Sin marca / por confirmar").trim().slice(0,80), category, description, condition, size, price, String(req.body.city || req.user.city || "España").trim().slice(0,80)]);
    await client.query("INSERT INTO listing_images(listing_id,image_url,position) VALUES($1,$2,0)", [listing.rows[0].id, `/uploads/${fileName}`]);
    await client.query("COMMIT");
    const result = await pool.query(`${listingSelect("WHERE l.id=$1", "FALSE AS is_favorite")} LIMIT 1`, [listing.rows[0].id]);
    res.status(201).json({ listing: normalizeListing(result.rows[0]) });
  } catch (error) {
    await client.query("ROLLBACK");
    await unlink(path.join(uploadDir, fileName)).catch(() => {});
    throw error;
  } finally { client.release(); }
});
patch("/listings/:id", requireAuth, async (req, res) => {
  const result = await pool.query(`UPDATE listings SET title=$3,description=$4,category=$5,condition=$6,size=$7,price=$8,brand=$9,updated_at=NOW()
    WHERE id=$1 AND owner_id=$2 AND status='published' RETURNING id`, [req.params.id, req.user.id, safeText(req.body.title,120,"Título"), String(req.body.description||"").trim().slice(0,4000), req.body.category, req.body.condition, req.body.size, Number(req.body.price), String(req.body.brand||"").trim().slice(0,80)]);
  if (!result.rowCount) throw fail(404, "LISTING_NOT_FOUND", "No encontramos ese anuncio.");
  res.json({ ok: true });
});
del("/listings/:id", requireAuth, async (req, res) => {
  const result = await pool.query("UPDATE listings SET status='deleted',deleted_at=NOW(),updated_at=NOW() WHERE id=$1 AND owner_id=$2 AND status <> 'deleted' RETURNING id", [req.params.id, req.user.id]);
  if (!result.rowCount) throw fail(404, "LISTING_NOT_FOUND", "No encontramos ese anuncio.");
  res.json({ ok: true });
});
api("/me/listings", requireAuth, async (req, res) => {
  const result = await pool.query(`${listingSelect("WHERE l.owner_id=$1 AND l.status <> 'deleted'", "FALSE AS is_favorite")} ORDER BY l.created_at DESC`, [req.user.id]);
  res.json({ listings: result.rows.map(normalizeListing) });
});

api("/favorites", requireAuth, async (req, res) => {
  const result = await pool.query(`${listingSelect("JOIN favorites fav ON fav.listing_id=l.id WHERE fav.user_id=$1 AND l.status='published'", "TRUE AS is_favorite")} ORDER BY fav.created_at DESC`, [req.user.id]);
  res.json({ listings: result.rows.map(normalizeListing) });
});
post("/listings/:id/favorite", requireAuth, async (req, res) => {
  const listing = await pool.query("SELECT id FROM listings WHERE id=$1 AND status='published'", [req.params.id]);
  if (!listing.rowCount) throw fail(404, "LISTING_NOT_FOUND", "No encontramos ese anuncio.");
  const result = await pool.query("DELETE FROM favorites WHERE user_id=$1 AND listing_id=$2 RETURNING listing_id", [req.user.id, req.params.id]);
  const favorite = result.rowCount === 0;
  if (favorite) await pool.query("INSERT INTO favorites(user_id,listing_id) VALUES($1,$2) ON CONFLICT DO NOTHING", [req.user.id, req.params.id]);
  res.json({ favorite });
});

post("/listings/:id/conversations", requireAuth, async (req, res) => {
  const listing = await pool.query("SELECT l.id,l.owner_id,u.is_active FROM listings l JOIN users u ON u.id=l.owner_id WHERE l.id=$1 AND l.status='published'", [req.params.id]);
  if (!listing.rowCount) throw fail(404, "LISTING_NOT_FOUND", "No encontramos ese anuncio.");
  const row = listing.rows[0];
  if (String(row.owner_id) === String(req.user.id)) throw fail(400, "OWN_LISTING", "No puedes iniciar una conversación con tu propio anuncio.");
  if (!row.is_active) throw fail(400, "EXAMPLE_LISTING", "Este anuncio es un ejemplo y no tiene vendedor conectado.");
  const result = await pool.query(`INSERT INTO conversations(listing_id,buyer_id,seller_id) VALUES($1,$2,$3)
    ON CONFLICT(listing_id,buyer_id,seller_id) DO UPDATE SET updated_at=conversations.updated_at RETURNING id`, [row.id, req.user.id, row.owner_id]);
  res.status(201).json({ conversationId: String(result.rows[0].id) });
});
api("/conversations", requireAuth, async (req, res) => {
  const result = await pool.query(`SELECT c.id,c.listing_id,c.updated_at,l.title,l.price,l.status,
    (SELECT li.image_url FROM listing_images li WHERE li.listing_id=l.id ORDER BY li.position LIMIT 1) AS image_url,
    u.id AS other_id,u.username AS other_username,u.display_name AS other_name,
    (SELECT body FROM messages m WHERE m.conversation_id=c.id ORDER BY m.id DESC LIMIT 1) AS last_message,
    (SELECT created_at FROM messages m WHERE m.conversation_id=c.id ORDER BY m.id DESC LIMIT 1) AS last_message_at,
    (SELECT count(*)::int FROM messages m WHERE m.conversation_id=c.id AND m.sender_id<>$1 AND m.read_at IS NULL) AS unread_count
    FROM conversations c JOIN listings l ON l.id=c.listing_id
    JOIN users u ON u.id=CASE WHEN c.buyer_id=$1 THEN c.seller_id ELSE c.buyer_id END
    WHERE c.buyer_id=$1 OR c.seller_id=$1 ORDER BY c.updated_at DESC`, [req.user.id]);
  res.json({ conversations: result.rows.map((row) => ({ id:String(row.id),listingId:String(row.listing_id),listingTitle:row.title,price:Number(row.price),image:row.image_url,otherUser:{id:String(row.other_id),username:row.other_username,displayName:row.other_name},lastMessage:row.last_message||"",lastMessageAt:row.last_message_at,unreadCount:row.unread_count })) });
});
api("/conversations/:id/messages", requireAuth, async (req, res) => {
  const conversation = await pool.query("SELECT id FROM conversations WHERE id=$1 AND (buyer_id=$2 OR seller_id=$2)", [req.params.id, req.user.id]);
  if (!conversation.rowCount) throw fail(404, "CONVERSATION_NOT_FOUND", "No encontramos esa conversación.");
  await pool.query("UPDATE messages SET read_at=NOW() WHERE conversation_id=$1 AND sender_id<>$2 AND read_at IS NULL", [req.params.id, req.user.id]);
  const result = await pool.query("SELECT m.id,m.sender_id,m.body,m.created_at,u.username,u.display_name FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.conversation_id=$1 ORDER BY m.id ASC LIMIT 500", [req.params.id]);
  res.json({ messages: result.rows.map((row) => ({ id:String(row.id),senderId:String(row.sender_id),body:row.body,createdAt:row.created_at,sender:{username:row.username,displayName:row.display_name} })) });
});
post("/conversations/:id/messages", requireAuth, async (req, res) => {
  const body = safeText(req.body.body, 2000, "Mensaje");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const conv = await client.query("SELECT id,buyer_id,seller_id FROM conversations WHERE id=$1 AND (buyer_id=$2 OR seller_id=$2) FOR UPDATE", [req.params.id, req.user.id]);
    if (!conv.rowCount) throw fail(404, "CONVERSATION_NOT_FOUND", "No encontramos esa conversación.");
    const result = await client.query("INSERT INTO messages(conversation_id,sender_id,body) VALUES($1,$2,$3) RETURNING id,created_at", [req.params.id, req.user.id, body]);
    await client.query("UPDATE conversations SET updated_at=NOW() WHERE id=$1", [req.params.id]);
    await client.query("COMMIT");
    res.status(201).json({ message:{id:String(result.rows[0].id),senderId:String(req.user.id),body,createdAt:result.rows[0].created_at,sender:publicUser(req.user)} });
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
});
post("/reports", requireAuth, async (req, res) => {
  const reason = safeText(req.body.reason,120,"Motivo");
  const listingId = req.body.listingId || null;
  const details = String(req.body.details||"").trim().slice(0,2000);
  const result = await pool.query("INSERT INTO moderation_reports(reporter_id,listing_id,reason,details) VALUES($1,$2,$3,$4) RETURNING id", [req.user.id,listingId,reason,details]);
  res.status(201).json({ reportId:String(result.rows[0].id) });
});
api("/price-estimate", async (req,res) => res.json({ estimate: await estimatePrice(String(req.query.category||"")) }));
post("/assist/analyze", async (req,res) => {
  const imageDataUrl = String(req.body.imageDataUrl || "");
  parseImage(imageDataUrl);
  const result = await recognizeImage(imageDataUrl, String(req.body.category||""));
  res.json(result);
});

// Serve only the frontend entry points; project documents and development files stay private.
const frontendFiles = { "/": "index.html", "/index.html": "index.html", "/styles.css": "styles.css", "/app.js": "app.js", "/product-data.js": "product-data.js", "/listing-assistant.js": "listing-assistant.js" };
for (const [url, file] of Object.entries(frontendFiles)) app.get(url, (_req, res) => res.sendFile(path.join(root, file)));
app.get("/favicon.ico", (_req,res) => res.status(204).end());
app.use((req,res,next) => next(fail(404,"NOT_FOUND","No encontramos esa página.")));
app.use((error,_req,res,_next) => {
  if (error.code === "23505") return res.status(409).json({ error:{code:"ALREADY_EXISTS",message:"Ese correo o nombre de usuario ya está registrado."} });
  if (error.type === "entity.too.large") return res.status(413).json({ error:{code:"REQUEST_TOO_LARGE",message:"La solicitud supera el tamaño permitido."} });
  const status = Number(error.status) || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ error:{code:error.code || "INTERNAL_ERROR",message:status >= 500 ? "Ha ocurrido un error. Inténtalo de nuevo." : error.message} });
});

async function seedExamples() {
  const existing = await pool.query("SELECT 1 FROM listings LIMIT 1");
  if (existing.rowCount) return;
  const userResult = await pool.query(`INSERT INTO users(email,username,password_hash,display_name,city,is_active)
    VALUES('catalogo@revive.invalid','catalogo_ejemplos','disabled-seed-account-do-not-login','Revive shop · ejemplos','España',FALSE)
    ON CONFLICT DO NOTHING RETURNING id`);
  let demoUserId = userResult.rows[0]?.id;
  if (!demoUserId) demoUserId = (await pool.query("SELECT id FROM users WHERE username='catalogo_ejemplos'")).rows[0].id;
  for (const product of sampleProducts) {
    const listing = await pool.query(`INSERT INTO listings(owner_id,title,brand,category,description,condition,size,price,city,status,published_at)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'published',$10) RETURNING id`, [demoUserId,product.title,product.brand,product.category,"Artículo de ejemplo para mostrar el catálogo. No corresponde a un vendedor real.",product.condition,product.size,product.price,product.city,product.date]);
    await pool.query("INSERT INTO listing_images(listing_id,image_url,position) VALUES($1,$2,0)", [listing.rows[0].id,product.image]);
  }
}

async function start() {
  await mkdir(uploadDir,{recursive:true});
  const schema=await readFile(path.join(__dirname,"schema.sql"),"utf8");
  await pool.query(schema);
  await seedExamples();
  app.listen(port,"0.0.0.0",()=>console.log(`Revive shop listo en http://localhost:${port}`));
}
start().catch((error)=>{console.error("No se pudo iniciar Revive shop:",error);process.exit(1);});

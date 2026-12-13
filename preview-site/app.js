import { categories, sampleProducts, filterProducts } from "./product-data.js";
import { analyzeListing, estimatePrice } from "./listing-assistant.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const STORAGE = { products: "revive-products-v1", favorites: "revive-favorites-v1", chats: "revive-chats-v1" };
const readStorage = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const writeStorage = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { showToast("No se pudo guardar en este navegador. Prueba con una foto más pequeña."); return false; }
};
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const euro = (value) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
const productDialog = $("#productDialog");
const sellDialog = $("#sellDialog");
const chatDialog = $("#chatDialog");
let customProducts = readStorage(STORAGE.products, []);
let favorites = new Set(readStorage(STORAGE.favorites, []));
let chats = readStorage(STORAGE.chats, {});
let products = [...customProducts, ...sampleProducts];
let query = "";
let selectedCategory = "Todo";
let favoritesOnly = false;
let visibleLimit = 8;
let pendingImage = "";
let activeChatProduct = null;
let toastTimer;

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function fillCategories() {
  const categoryFilter = $("#categoryFilter");
  const listingCategory = $("#listingCategory");
  categoryFilter.innerHTML = `<option value="Todo">Todas las categorías</option>${categories.filter((item) => item !== "Todo").map((item) => `<option value="${escapeHTML(item)}">${escapeHTML(item)}</option>`).join("")}`;
  listingCategory.innerHTML = `<option value="">Elige una categoría</option>${categories.filter((item) => item !== "Todo").map((item) => `<option value="${escapeHTML(item)}">${escapeHTML(item)}</option>`).join("")}`;
  $("#quickCategories").innerHTML = categories.map((item) => `<button class="category-pill${item === "Todo" ? " selected" : ""}" type="button" data-category="${escapeHTML(item)}">${item === "Todo" ? "Todo" : escapeHTML(item)}</button>`).join("");
}

function getVisibleProducts() {
  let result = filterProducts(products, { query, category: selectedCategory, sort: $("#sortSelect").value });
  const maximumPrice = $("#priceFilter").value;
  if (maximumPrice !== "all") result = result.filter((product) => Number(product.price) <= Number(maximumPrice));
  if (favoritesOnly) result = result.filter((product) => favorites.has(product.id));
  return result;
}

function renderProduct(product) {
  const safeId = escapeHTML(product.id);
  const saved = favorites.has(product.id);
  const initials = escapeHTML((product.seller || "RS").slice(0, 2).toUpperCase());
  return `<article class="product-card" data-product-id="${safeId}" tabindex="0" aria-label="Ver ${escapeHTML(product.title)}, ${euro(product.price)}">
    <div class="product-image-wrap"><img class="product-image" src="${escapeHTML(product.image)}" alt="${escapeHTML(product.title)}" loading="lazy" /><button class="product-save${saved ? " saved" : ""}" type="button" aria-label="${saved ? "Quitar de favoritos" : "Añadir a favoritos"}" aria-pressed="${saved}" data-favorite-id="${safeId}">${saved ? "♥" : "♡"}</button><span class="product-condition">${escapeHTML(product.condition)}</span></div>
    <div class="product-info"><h3 class="product-title">${escapeHTML(product.title)}</h3><span class="product-size">Talla ${escapeHTML(product.size || "Única")}</span><strong class="product-price">${euro(product.price)}</strong><div class="product-meta"><span class="seller-dot">${initials}</span><span>${escapeHTML(product.seller || "armario_revive")}</span><span>·</span><span>${escapeHTML(product.city || "España")}</span></div></div>
  </article>`;
}

function renderCatalog() {
  const result = getVisibleProducts();
  const grid = $("#productGrid");
  const empty = $("#emptyState");
  const shown = result.slice(0, visibleLimit);
  grid.innerHTML = shown.map(renderProduct).join("");
  grid.classList.toggle("hidden", result.length === 0);
  empty.classList.toggle("hidden", result.length > 0);
  $("#resultCount").textContent = favoritesOnly ? `${result.length} favoritos` : `${result.length} prendas`;
  $("#favoritesCount").textContent = favorites.size;
  $("#showMore").classList.toggle("hidden", result.length <= visibleLimit);
  $("#showMore").innerHTML = visibleLimit >= result.length ? "Ver menos <span>↑</span>" : "Ver más prendas <span>↓</span>";
  const maxPrice = $("#priceFilter").value;
  $("#activeFilters").innerHTML = `${selectedCategory !== "Todo" ? `<span class="filter-chip">${escapeHTML(selectedCategory)}</span>` : ""}${query ? `<span class="filter-chip">“${escapeHTML(query)}”</span>` : ""}${maxPrice !== "all" ? `<span class="filter-chip">Hasta ${escapeHTML(maxPrice)} €</span>` : ""}${favoritesOnly ? `<span class="filter-chip">Solo favoritos</span>` : ""}`;
}

function selectCategory(category) {
  selectedCategory = category;
  $("#categoryFilter").value = category;
  $$(".category-pill").forEach((button) => button.classList.toggle("selected", button.dataset.category === category));
  visibleLimit = 8;
  renderCatalog();
}

function openDialog(dialog) {
  if (!dialog.open) dialog.showModal();
}

function openProduct(productId) {
  const product = products.find((item) => item.id === productId);
  if (!product) return;
  $("#productDetail").innerHTML = `<div class="product-detail-layout"><img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.title)}" /><div class="detail-info"><span class="detail-kicker">${escapeHTML(product.category)} · SEGUNDA MANO</span><h2>${escapeHTML(product.title)}</h2><div class="detail-price">${euro(product.price)}</div><div class="detail-meta"><span>Talla ${escapeHTML(product.size || "Única")}</span><span>${escapeHTML(product.condition)}</span><span>${escapeHTML(product.city || "España")}</span></div><p>${escapeHTML(product.description || "Una prenda con más vida por delante. Pregunta al vendedor por los detalles.")}</p><div class="seller-card"><span class="seller-avatar">${escapeHTML((product.seller || "RS").slice(0, 2).toUpperCase())}</span><span><strong>${escapeHTML(product.seller || "armario_revive")}</strong><small>En Revive shop · ${escapeHTML(product.city || "España")}</small></span></div><button class="button button-teal full-width" type="button" data-contact-id="${escapeHTML(product.id)}">Hablar con el vendedor <span>↗</span></button><p class="detail-message-note">Pago y entrega se acuerdan directamente por chat.</p></div></div>`;
  openDialog(productDialog);
}

function openChat(productId) {
  const product = products.find((item) => item.id === productId);
  if (!product) return;
  activeChatProduct = product;
  $("#chatProduct").innerHTML = `<img src="${escapeHTML(product.image)}" alt="" /><div><strong>${escapeHTML(product.title)}</strong><span>${euro(product.price)} · ${escapeHTML(product.seller || "vendedor")}</span></div>`;
  const savedMessages = chats[product.id] || [];
  const thread = $("#chatThread");
  thread.innerHTML = savedMessages.map((message) => `<div class="message-bubble user-bubble">${escapeHTML(message.text)}</div>`).join("") || `<div class="chat-empty">Todavía no hay mensajes. Escribe al vendedor para empezar.</div>`;
  productDialog.close();
  openDialog(chatDialog);
  setTimeout(() => $("#chatInput").focus(), 50);
}

function setSellStep(step) {
  $("#sellStepPhoto").classList.toggle("hidden", step !== "photo");
  $("#sellStepEdit").classList.toggle("hidden", step !== "edit");
  $("#sellStepDone").classList.toggle("hidden", step !== "done");
  $("#sellProgress").style.width = step === "photo" ? "34%" : step === "edit" ? "69%" : "100%";
}

function updatePriceHint() {
  const category = $("#listingCategory").value || "Ropa";
  const conditionValue = $("#listingForm").elements.condition.value;
  const condition = conditionValue === "Muy buen estado" ? "Muy bueno" : conditionValue === "Estado aceptable" ? "Aceptable" : conditionValue;
  const estimate = estimatePrice(category, condition);
  $("#priceHint").textContent = `Orientación de demostración: ${euro(estimate.min)}–${euro(estimate.max)} · confianza baja. No es una tasación; elige el precio que te parezca.`;
  if ($("#listingPrice").dataset.priceEdited !== "true") $("#listingPrice").value = estimate.recommended;
}

function resetSellFlow() {
  pendingImage = "";
  $("#photoInput").value = "";
  $("#listingForm").reset();
  $("#listingPrice").dataset.priceEdited = "false";
  $("#listingSeller").value = "Tu armario";
  $("#uploadPreview").removeAttribute("src");
  setSellStep("photo");
}

async function compressPhoto(file) {
  if (file.size > 10 * 1024 * 1024) throw new Error("La foto debe pesar menos de 10 MB.");
  if (!file.type.startsWith("image/")) throw new Error("Elige un archivo de imagen válido.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvas.toDataURL("image/jpeg", 0.76);
}

async function handlePhoto(file) {
  if (!file) return;
  try {
    pendingImage = await compressPhoto(file);
    $("#uploadPreview").src = pendingImage;
    const selected = $("#listingCategory").value;
    const suggestion = await analyzeListing(file, selected);
    $("#listingTitle").value = suggestion.title;
    const categorySelect = $("#listingCategory");
    categorySelect.value = [...categorySelect.options].some((option) => option.value === suggestion.category) ? suggestion.category : "Ropa";
    $("#listingForm").elements.condition.value = suggestion.condition === "Buen estado" ? "Buen estado" : "Muy buen estado";
    $("#listingDescription").value = suggestion.description;
    $("#listingPrice").value = suggestion.priceEstimate.recommended;
    $("#listingPrice").dataset.priceEdited = "false";
    $("#analysisNotice").textContent = suggestion.notice;
    $("#listingSize").value = ["Bolsos", "Accesorios"].includes(categorySelect.value) ? "Única" : "M";
    updatePriceHint();
    $("#sellTitle").innerHTML = "Revisa tu <em>anuncio.</em>";
    setSellStep("edit");
  } catch (error) {
    showToast(error.message || "No se pudo abrir la imagen.");
  }
}

function publishListing(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const product = {
    id: `local-${Date.now()}`,
    title: form.get("title").trim(),
    brand: "Sin marca / por confirmar",
    category: form.get("category"),
    price: Number(form.get("price")),
    condition: form.get("condition"),
    size: form.get("size") || "Única",
    seller: form.get("seller").trim() || "Tu armario",
    city: "España",
    date: new Date().toISOString().slice(0, 10),
    image: pendingImage,
    description: form.get("description").trim(),
  };
  if (!product.title || !product.category || !Number.isFinite(product.price) || product.price < 1 || !pendingImage) {
    showToast("Completa el título, la categoría, el precio y la foto.");
    return;
  }
  const updatedProducts = [product, ...customProducts];
  if (!writeStorage(STORAGE.products, updatedProducts)) return;
  customProducts = updatedProducts;
  products = [...customProducts, ...sampleProducts];
  $("#publishConfirmation").textContent = `“${product.title}” se ha guardado en este navegador. La demo no lo publica en internet ni envía mensajes a vendedores.`;
  $("#sellTitle").textContent = "Publicado.";
  setSellStep("done");
  query = "";
  $("#searchInput").value = "";
  favoritesOnly = false;
  $("#priceFilter").value = "all";
  $("#favoritesToggle").classList.remove("active");
  selectCategory("Todo");
  showToast("Tu anuncio ya está en Revive shop.");
}

function toggleFavorite(productId) {
  if (favorites.has(productId)) favorites.delete(productId);
  else favorites.add(productId);
  writeStorage(STORAGE.favorites, [...favorites]);
  renderCatalog();
}

function renderChatMessages() {
  if (!activeChatProduct) return;
  const thread = $("#chatThread");
  const savedMessages = chats[activeChatProduct.id] || [];
  thread.innerHTML = savedMessages.map((message) => `<div class="message-bubble user-bubble">${escapeHTML(message.text)}</div>`).join("") || `<div class="chat-empty">Todavía no hay mensajes. Escribe al vendedor para empezar.</div>`;
  thread.scrollTop = thread.scrollHeight;
}

function initialize() {
  fillCategories();
  renderCatalog();
  $("#searchForm").addEventListener("submit", (event) => { event.preventDefault(); query = $("#searchInput").value.trim(); visibleLimit = 8; renderCatalog(); $("#catalogo").scrollIntoView({ behavior: "smooth" }); });
  $("#searchInput").addEventListener("input", (event) => { query = event.target.value.trim(); visibleLimit = 8; renderCatalog(); });
  $("#categoryFilter").addEventListener("change", (event) => selectCategory(event.target.value));
  $("#sortSelect").addEventListener("change", renderCatalog);
  $("#priceFilter").addEventListener("change", () => { visibleLimit = 8; renderCatalog(); });
  $("#quickCategories").addEventListener("click", (event) => { const button = event.target.closest("[data-category]"); if (button) selectCategory(button.dataset.category); });
  $("#productGrid").addEventListener("click", (event) => {
    const favoriteButton = event.target.closest("[data-favorite-id]");
    if (favoriteButton) { event.stopPropagation(); toggleFavorite(favoriteButton.dataset.favoriteId); return; }
    const card = event.target.closest("[data-product-id]");
    if (card) openProduct(card.dataset.productId);
  });
  $("#productGrid").addEventListener("keydown", (event) => { if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-product-id]")) { event.preventDefault(); openProduct(event.target.dataset.productId); } });
  $("#productDetail").addEventListener("click", (event) => { const button = event.target.closest("[data-contact-id]"); if (button) openChat(button.dataset.contactId); });
  $("#favoritesToggle").addEventListener("click", () => { favoritesOnly = !favoritesOnly; $("#favoritesToggle").classList.toggle("active", favoritesOnly); visibleLimit = 8; renderCatalog(); $("#catalogo").scrollIntoView({ behavior: "smooth" }); });
  $("#showMore").addEventListener("click", () => { visibleLimit = visibleLimit >= getVisibleProducts().length ? 8 : getVisibleProducts().length; renderCatalog(); });
  $("#clearFilters").addEventListener("click", () => { query = ""; $("#searchInput").value = ""; $("#priceFilter").value = "all"; favoritesOnly = false; $("#favoritesToggle").classList.remove("active"); selectCategory("Todo"); });
  $$("[data-open-sell]").forEach((button) => button.addEventListener("click", () => { resetSellFlow(); $("#sellTitle").innerHTML = "Tu prenda, <em>en marcha.</em>"; openDialog(sellDialog); }));
  $$("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => { const dialog = button.closest("dialog"); if (dialog) dialog.close(); }));
  [sellDialog, productDialog, chatDialog].forEach((dialog) => dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); }));
  sellDialog.addEventListener("close", resetSellFlow);
  $("#photoInput").addEventListener("change", (event) => handlePhoto(event.target.files?.[0]));
  $("#replacePhoto").addEventListener("click", () => $("#photoInput").click());
  $("#listingForm").addEventListener("submit", publishListing);
  $("#listingPrice").addEventListener("input", () => { $("#listingPrice").dataset.priceEdited = "true"; });
  $("#listingCategory").addEventListener("change", () => { if (["Bolsos", "Accesorios"].includes($("#listingCategory").value)) $("#listingSize").value = "Única"; updatePriceHint(); });
  $("#listingForm").elements.condition.addEventListener("change", updatePriceHint);
  $("#chatForm").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!activeChatProduct) return;
    const input = $("#chatInput");
    const text = input.value.trim();
    if (!text) return;
    chats[activeChatProduct.id] ??= [];
    chats[activeChatProduct.id].push({ text, date: new Date().toISOString() });
    writeStorage(STORAGE.chats, chats);
    input.value = "";
    renderChatMessages();
    showToast("Mensaje guardado en esta demo.");
  });
  $("#mobileMenu").addEventListener("click", () => { const nav = $(".main-nav"); nav.classList.toggle("open"); $("#mobileMenu").setAttribute("aria-expanded", String(nav.classList.contains("open"))); });
  $$(".main-nav a").forEach((link) => link.addEventListener("click", () => $(".main-nav").classList.remove("open")));
}

initialize();

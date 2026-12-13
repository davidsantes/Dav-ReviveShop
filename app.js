import { categories, sampleProducts } from "./product-data.js";
import { analyzeListing } from "./listing-assistant.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const euro = (value) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
const esc = (value = "") => String(value).replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
let currentUser = null;
let products = [];
let favorites = new Set();
let query = "";
let selectedCategory = "Todo";
let favoritesOnly = false;
let visibleLimit = 8;
let pendingImage = "";
let pendingAction = null;
let authMode = "login";
let activeConversationId = null;
let activeConversationProduct = null;
let chatPoll = null;
let toastTimer;

async function api(url, options = {}) {
  const response = await fetch(`/api${url}`, {
    credentials: "same-origin",
    ...options,
    headers: { ...(options.body ? { "Content-Type":"application/json" } : {}), ...(options.headers || {}) },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error?.message || `Error ${response.status}`);
  return payload;
}
function showToast(message) {
  const toast = $("#toast"); toast.textContent = message; toast.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}
function openDialog(dialog) { if (!dialog.open) dialog.showModal(); }
function resetCategories() {
  $("#categoryFilter").innerHTML = `<option value="Todo">Todas las categorías</option>${categories.filter((c)=>c!=="Todo").map((c)=>`<option value="${esc(c)}">${esc(c)}</option>`).join("")}`;
  $("#listingCategory").innerHTML = `<option value="">Elige una categoría</option>${categories.filter((c)=>c!=="Todo").map((c)=>`<option value="${esc(c)}">${esc(c)}</option>`).join("")}`;
  $("#quickCategories").innerHTML = categories.map((c)=>`<button class="category-pill${c==="Todo"?" selected":""}" type="button" data-category="${esc(c)}">${c==="Todo"?"Todo":esc(c)}</button>`).join("");
}
function filteredProducts() {
  return favoritesOnly ? products.filter((p)=>favorites.has(String(p.id))) : products;
}
function productCard(product) {
  const id = String(product.id); const saved = favorites.has(id);
  const initials = esc((product.seller || "RS").slice(0,2).toUpperCase());
  return `<article class="product-card" data-product-id="${esc(id)}" tabindex="0" aria-label="Ver ${esc(product.title)}, ${euro(product.price)}">
    <div class="product-image-wrap"><img class="product-image" src="${esc(product.image)}" alt="${esc(product.title)}" loading="lazy" /><button class="product-save${saved?" saved":""}" type="button" aria-label="${saved?"Quitar de favoritos":"Añadir a favoritos"}" aria-pressed="${saved}" data-favorite-id="${esc(id)}">${saved?"♥":"♡"}</button><span class="product-condition">${esc(product.condition)}</span></div>
    <div class="product-info"><h3 class="product-title">${esc(product.title)}</h3><span class="product-size">Talla ${esc(product.size||"Única")}</span><strong class="product-price">${euro(product.price)}</strong><div class="product-meta"><span class="seller-dot">${initials}</span><span>${esc(product.seller||"armario_revive")}</span><span>·</span><span>${esc(product.city||"España")}</span></div></div></article>`;
}
function renderCatalog() {
  const shown = filteredProducts().slice(0,visibleLimit);
  $("#productGrid").innerHTML = shown.map(productCard).join("");
  $("#productGrid").classList.toggle("hidden",shown.length===0);
  $("#emptyState").classList.toggle("hidden",shown.length>0);
  $("#resultCount").textContent = favoritesOnly ? `${products.length} favoritos` : `${products.length} prendas`;
  $("#favoritesCount").textContent = favorites.size;
  $("#showMore").classList.toggle("hidden",filteredProducts().length<=visibleLimit);
  $("#showMore").innerHTML = visibleLimit>=filteredProducts().length ? "Ver menos <span>↑</span>" : "Ver más prendas <span>↓</span>";
  const maxPrice=$("#priceFilter").value;
  $("#activeFilters").innerHTML = `${selectedCategory!=="Todo"?`<span class="filter-chip">${esc(selectedCategory)}</span>`:""}${query?`<span class="filter-chip">“${esc(query)}”</span>`:""}${maxPrice!=="all"?`<span class="filter-chip">Hasta ${esc(maxPrice)} €</span>`:""}${favoritesOnly?`<span class="filter-chip">Solo favoritos</span>`:""}`;
}
let catalogTimer;
async function loadCatalog() {
  clearTimeout(catalogTimer);
  catalogTimer=setTimeout(async()=>{
    const params=new URLSearchParams();
    if(query) params.set("q",query);
    if(selectedCategory!=="Todo") params.set("category",selectedCategory);
    if($("#priceFilter").value!=="all") params.set("maxPrice",$("#priceFilter").value);
    params.set("sort",$("#sortSelect").value);
    try { const data=await api(`/listings?${params}`); products=data.listings; visibleLimit=8; renderCatalog(); }
    catch(error){ showToast(error.message); }
  },150);
}
function setCategory(category) {
  selectedCategory=category; $("#categoryFilter").value=category;
  $$(".category-pill").forEach((button)=>button.classList.toggle("selected",button.dataset.category===category));
  loadCatalog();
}
function showAuth(mode = "login", after = null) {
  authMode=mode; pendingAction=after; setAuthMode(mode); openDialog($("#authDialog"));
}
function setAuthMode(mode) {
  authMode=mode;
  $("#authTitle").innerHTML=mode==="register"?"Únete a <em>Revive shop.</em>":"Entra en la comunidad.";
  $("#authSubmit").textContent=mode==="register"?"Crear cuenta":"Entrar";
  $("#authForm").elements.password.autocomplete=mode==="register"?"new-password":"current-password";
  $$("[data-auth-mode]").forEach((button)=>button.classList.toggle("active",button.dataset.authMode===mode));
  $$(".register-only").forEach((field)=>field.classList.toggle("hidden",mode!=="register"));
  $("#authForm").elements.username.required=mode==="register";
  $("#authError").classList.add("hidden");
}
function updateAuthControls() {
  const account=$("#accountButton");
  account.textContent=currentUser?`${currentUser.displayName} · Salir`:"Entrar";
  account.title=currentUser?`Sesión de ${currentUser.username}. Pulsa para salir.`:"Iniciar sesión o crear cuenta";
  $("#messagesButton").classList.toggle("hidden",!currentUser);
}
async function loadFavorites() {
  if(!currentUser){favorites=new Set();renderCatalog();return;}
  try {const data=await api("/favorites");favorites=new Set(data.listings.map((item)=>String(item.id)));renderCatalog();}
  catch(error){showToast(error.message);}
}
async function loadSession() {
  try {const data=await api("/auth/me");currentUser=data.user;updateAuthControls();await loadFavorites();}
  catch {currentUser=null;updateAuthControls();await loadFavorites();}
}
async function handleAuth(event) {
  event.preventDefault(); const form=new FormData(event.currentTarget);
  const body={email:String(form.get("email")).trim(),password:String(form.get("password"))};
  if(authMode==="register") Object.assign(body,{username:String(form.get("username")).trim(),displayName:String(form.get("displayName")||form.get("username")).trim(),city:String(form.get("city")||"España").trim()});
  try {
    const result=await api(authMode==="register"?"/auth/register":"/auth/login",{method:"POST",body:JSON.stringify(body)});
    currentUser=result.user;updateAuthControls();await loadFavorites();$("#authDialog").close();$("#authForm").reset();
    showToast(`Hola, ${currentUser.displayName}.`);
    const action=pendingAction;pendingAction=null;
    if(action?.type==="sell") openSell();
    if(action?.type==="contact") openChat(action.listingId);
    if(action?.type==="favorites") toggleFavorites();
  } catch(error) {$("#authError").textContent=error.message;$("#authError").classList.remove("hidden");}
}
async function logout() {
  try {await api("/auth/logout",{method:"POST"});} catch {}
  currentUser=null;favorites=new Set();favoritesOnly=false;$("#favoritesToggle").classList.remove("active");updateAuthControls();loadCatalog();showToast("Has cerrado sesión.");
}
async function toggleFavorite(id) {
  if(!currentUser){showAuth("login",{type:"favorites"});return;}
  try {const data=await api(`/listings/${encodeURIComponent(id)}/favorite`,{method:"POST",body:JSON.stringify({})});if(data.favorite)favorites.add(id);else favorites.delete(id);renderCatalog();}
  catch(error){showToast(error.message);}
}
async function toggleFavorites() {
  if(!currentUser){showAuth("login",{type:"favorites"});return;}
  favoritesOnly=!favoritesOnly;$("#favoritesToggle").classList.toggle("active",favoritesOnly);
  renderCatalog();
  $("#catalogo").scrollIntoView({behavior:"smooth"});
}
function productById(id){return products.find((item)=>String(item.id)===String(id));}
function openProduct(id) {
  const product=productById(id);if(!product)return;
  const action=product.contactable?`<button class="button button-teal full-width" type="button" data-contact-id="${esc(product.id)}">Hablar con el vendedor <span>↗</span></button>`:`<div class="example-note">Anuncio de ejemplo: no corresponde a un vendedor real.</div>`;
  $("#productDetail").innerHTML=`<div class="product-detail-layout"><img src="${esc(product.image)}" alt="${esc(product.title)}" /><div class="detail-info"><span class="detail-kicker">${esc(product.category)} · SEGUNDA MANO</span><h2>${esc(product.title)}</h2><div class="detail-price">${euro(product.price)}</div><div class="detail-meta"><span>Talla ${esc(product.size||"Única")}</span><span>${esc(product.condition)}</span><span>${esc(product.city||"España")}</span></div><p>${esc(product.description||"Una prenda con más vida por delante.")}</p><div class="seller-card"><span class="seller-avatar">${esc((product.seller||"RS").slice(0,2).toUpperCase())}</span><span><strong>${esc(product.seller||"armario_revive")}</strong><small>En Revive shop · ${esc(product.city||"España")}</small></span></div>${action}<p class="detail-message-note">Pago y entrega se acuerdan directamente por chat.</p></div></div>`;
  openDialog($("#productDialog"));
}
async function openChat(listingId) {
  const product=productById(listingId);
  if(!product?.contactable){showToast("Este anuncio de ejemplo no tiene vendedor conectado.");return;}
  if(!currentUser){showAuth("login",{type:"contact",listingId});return;}
  try {
    const result=await api(`/listings/${encodeURIComponent(listingId)}/conversations`,{method:"POST",body:JSON.stringify({})});
    activeConversationId=result.conversationId;activeConversationProduct=product;
    $("#chatProduct").innerHTML=`<img src="${esc(product.image)}" alt="" /><div><strong>${esc(product.title)}</strong><span>${euro(product.price)} · ${esc(product.seller)}</span></div>`;
    $("#productDialog").close();await loadMessages();openDialog($("#chatDialog"));
    clearInterval(chatPoll);chatPoll=setInterval(()=>{if($("#chatDialog").open)loadMessages();},4000);
    setTimeout(()=>$("#chatInput").focus(),50);
  } catch(error){showToast(error.message);}
}
async function loadMessages() {
  if(!activeConversationId)return;
  try {const data=await api(`/conversations/${activeConversationId}/messages`);$("#chatThread").innerHTML=data.messages.map((m)=>`<div class="message-bubble${m.senderId===String(currentUser.id)?" user-bubble":""}"><b>${esc(m.sender.displayName)}</b><br>${esc(m.body)}</div>`).join("")||`<div class="chat-empty">Todavía no hay mensajes. Escribe para empezar.</div>`;$("#chatThread").scrollTop=$("#chatThread").scrollHeight;}
  catch(error){showToast(error.message);clearInterval(chatPoll);}
}
async function sendMessage(event) {
  event.preventDefault();if(!activeConversationId)return;
  const input=$("#chatInput"),body=input.value.trim();if(!body)return;
  try {await api(`/conversations/${activeConversationId}/messages`,{method:"POST",body:JSON.stringify({body})});input.value="";await loadMessages();}
  catch(error){showToast(error.message);}
}
async function openInbox() {
  if(!currentUser){showAuth("login");return;}
  try {
    const data=await api("/conversations");
    $("#inboxList").innerHTML=data.conversations.map((c)=>`<button type="button" class="inbox-item" data-conversation-id="${esc(c.id)}" data-listing-id="${esc(c.listingId)}"><img src="${esc(c.image||"")}" alt=""/><span><strong>${esc(c.listingTitle)}</strong><small>${esc(c.otherUser.displayName)} · ${esc(c.lastMessage||"Sin mensajes")}</small></span>${c.unreadCount?`<b class="unread-badge">${c.unreadCount}</b>`:""}</button>`).join("")||`<div class="inbox-empty">Aún no tienes conversaciones. Contacta con un vendedor desde un anuncio.</div>`;
    openDialog($("#inboxDialog"));
  }catch(error){showToast(error.message);}
}
async function openExistingConversation(conversationId, listingId) {
  try {
    const data=await api("/conversations");const conv=data.conversations.find((item)=>item.id===conversationId);
    activeConversationId=conversationId;activeConversationProduct=productById(listingId)||{title:conv?.listingTitle||"Artículo",price:conv?.price||0,image:conv?.image||"",seller:conv?.otherUser.displayName||""};
    $("#chatProduct").innerHTML=`<img src="${esc(activeConversationProduct.image)}" alt="" /><div><strong>${esc(activeConversationProduct.title)}</strong><span>${euro(activeConversationProduct.price)} · ${esc(activeConversationProduct.seller)}</span></div>`;
    $("#inboxDialog").close();await loadMessages();openDialog($("#chatDialog"));clearInterval(chatPoll);chatPoll=setInterval(()=>{if($("#chatDialog").open)loadMessages();},4000);
  }catch(error){showToast(error.message);}
}
function setSellStep(step) {
  $("#sellStepPhoto").classList.toggle("hidden",step!=="photo");$("#sellStepEdit").classList.toggle("hidden",step!=="edit");$("#sellStepDone").classList.toggle("hidden",step!=="done");
  $("#sellProgress").style.width=step==="photo"?"34%":step==="edit"?"69%":"100%";
}
function resetSellFlow() {
  pendingImage="";$("#photoInput").value="";$("#listingForm").reset();$("#listingPrice").dataset.priceEdited="false";$("#uploadPreview").removeAttribute("src");setSellStep("photo");
}
async function compressPhoto(file) {
  if(file.size>10*1024*1024)throw new Error("La foto debe pesar menos de 10 MB.");
  if(!file.type.startsWith("image/"))throw new Error("Elige un archivo de imagen válido.");
  let bitmap;
  try { bitmap=await createImageBitmap(file); }
  catch {
    const sourceUrl=URL.createObjectURL(file);const image=new Image();image.src=sourceUrl;
    try { await image.decode();bitmap={source:image,width:image.naturalWidth,height:image.naturalHeight,close:()=>URL.revokeObjectURL(sourceUrl)}; }
    catch { URL.revokeObjectURL(sourceUrl);throw new Error("No se pudo leer la imagen. Prueba con otra foto JPG, PNG o WebP."); }
  }
  try {
    const scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement("canvas");canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
    const context=canvas.getContext("2d");if(!context)throw new Error("No se pudo preparar la foto. Inténtalo de nuevo.");
    context.drawImage(bitmap.source||bitmap,0,0,canvas.width,canvas.height);return canvas.toDataURL("image/jpeg",0.76);
  } finally { bitmap.close?.(); }
}
async function updatePriceHint() {
  const category=$("#listingCategory").value;if(!category){$("#priceHint").textContent="Elige una categoría para consultar comparables.";return;}
  try {
    const {estimate}=await api(`/price-estimate?category=${encodeURIComponent(category)}`);
    if(!estimate.available){$("#priceHint").textContent=estimate.reason;return;}
    $("#priceHint").textContent=`Orientación: ${euro(estimate.min)}–${euro(estimate.max)} · mediana ${euro(estimate.recommended)} · ${estimate.comparableCount} artículos publicados. Es una referencia; decide tú el precio.`;
    if($("#listingPrice").dataset.priceEdited!=="true")$("#listingPrice").value=estimate.recommended;
  }catch(error){$("#priceHint").textContent=error.message;}
}
async function handlePhoto(file) {
  if(!file)return;
  try {
    pendingImage=await compressPhoto(file);$("#uploadPreview").src=pendingImage;
    const selected=$("#listingCategory").value;
    let response;
    try { response=await api("/assist/analyze",{method:"POST",body:JSON.stringify({imageDataUrl:pendingImage,category:selected})}); }
    catch(error) { response={available:false,reason:`No se pudo completar el reconocimiento automático (${error.message}).`}; }
    if(response.available){
      const suggestion=response.suggestion;$("#listingTitle").value=suggestion.title;$("#listingBrand").value=suggestion.brand;$("#listingCategory").value=suggestion.category;$("#listingForm").elements.condition.value=suggestion.condition;$("#listingSize").value=["Bolsos","Accesorios"].includes(suggestion.category)?"Única":suggestion.size;$("#listingDescription").value=suggestion.description;$("#analysisNotice").textContent=response.notice;
    }else{
      const fallback=await analyzeListing(file,selected);$("#listingTitle").value=fallback.title;$("#listingBrand").value=fallback.brand;$("#listingCategory").value=fallback.category;$("#listingForm").elements.condition.value=fallback.condition;$("#listingDescription").value=fallback.description;$("#analysisNotice").textContent=`${response.reason} La sugerencia local usa el nombre del archivo; revisa todos los campos.`;
    }
    $("#listingPrice").dataset.priceEdited="false";$("#sellTitle").innerHTML="Revisa tu <em>anuncio.</em>";setSellStep("edit");await updatePriceHint();
  }catch(error){showToast(error.message||"No se pudo analizar la imagen.");}
}
async function publishListing(event) {
  event.preventDefault();if(!currentUser){showAuth("login",{type:"sell"});return;}
  const form=new FormData(event.currentTarget);
  const body={title:String(form.get("title")).trim(),brand:String(form.get("brand")||"").trim(),category:form.get("category"),condition:form.get("condition"),size:form.get("size")||"Única",description:String(form.get("description")||"").trim(),price:Number(form.get("price")),imageDataUrl:pendingImage};
  try {
    const result=await api("/listings",{method:"POST",body:JSON.stringify(body)});products=[result.listing,...products];favoritesOnly=false;$("#favoritesToggle").classList.remove("active");$("#publishConfirmation").textContent=`“${result.listing.title}” ya está publicado y visible para todas las personas.`;$("#sellTitle").textContent="Publicado.";setSellStep("done");renderCatalog();showToast("Tu anuncio ya está en Revive shop.");
  }catch(error){showToast(error.message);}
}
function openSell(){if(!currentUser){showAuth("login",{type:"sell"});return;}resetSellFlow();$("#sellTitle").innerHTML="Tu prenda, <em>en marcha.</em>";openDialog($("#sellDialog"));}
function initialize() {
  resetCategories();loadSession();loadCatalog();
  $("#searchForm").addEventListener("submit",(event)=>{event.preventDefault();query=$("#searchInput").value.trim();loadCatalog();$("#catalogo").scrollIntoView({behavior:"smooth"});});
  $("#searchInput").addEventListener("input",(event)=>{query=event.target.value.trim();loadCatalog();});
  $("#categoryFilter").addEventListener("change",(event)=>setCategory(event.target.value));
  $("#sortSelect").addEventListener("change",loadCatalog);$("#priceFilter").addEventListener("change",loadCatalog);
  $("#quickCategories").addEventListener("click",(event)=>{const button=event.target.closest("[data-category]");if(button)setCategory(button.dataset.category);});
  $("#productGrid").addEventListener("click",(event)=>{const favorite=event.target.closest("[data-favorite-id]");if(favorite){event.stopPropagation();toggleFavorite(favorite.dataset.favoriteId);return;}const card=event.target.closest("[data-product-id]");if(card)openProduct(card.dataset.productId);});
  $("#productGrid").addEventListener("keydown",(event)=>{if((event.key==="Enter"||event.key===" ")&&event.target.matches("[data-product-id]")){event.preventDefault();openProduct(event.target.dataset.productId);}});
  $("#productDetail").addEventListener("click",(event)=>{const button=event.target.closest("[data-contact-id]");if(button)openChat(button.dataset.contactId);});
  $("#favoritesToggle").addEventListener("click",toggleFavorites);
  $("#showMore").addEventListener("click",()=>{visibleLimit=visibleLimit>=filteredProducts().length?8:filteredProducts().length;renderCatalog();});
  $("#clearFilters").addEventListener("click",()=>{query="";$("#searchInput").value="";$("#priceFilter").value="all";favoritesOnly=false;$("#favoritesToggle").classList.remove("active");setCategory("Todo");});
  $$("[data-open-sell]").forEach((button)=>button.addEventListener("click",openSell));
  $$("[data-close-dialog]").forEach((button)=>button.addEventListener("click",()=>button.closest("dialog")?.close()));
  [$("#sellDialog"),$("#productDialog"),$("#chatDialog"),$("#authDialog"),$("#inboxDialog")].forEach((dialog)=>dialog.addEventListener("click",(event)=>{if(event.target===dialog)dialog.close();}));
  $("#sellDialog").addEventListener("close",resetSellFlow);$("#chatDialog").addEventListener("close",()=>clearInterval(chatPoll));
  $("#photoInput").addEventListener("change",(event)=>handlePhoto(event.target.files?.[0]));$("#replacePhoto").addEventListener("click",()=>$("#photoInput").click());
  $("#listingForm").addEventListener("submit",publishListing);$("#listingPrice").addEventListener("input",()=>$("#listingPrice").dataset.priceEdited="true");
  $("#listingCategory").addEventListener("change",()=>{if(["Bolsos","Accesorios"].includes($("#listingCategory").value))$("#listingSize").value="Única";updatePriceHint();});
  $("#authForm").addEventListener("submit",handleAuth);$$("[data-auth-mode]").forEach((button)=>button.addEventListener("click",()=>setAuthMode(button.dataset.authMode)));
  $("#accountButton").addEventListener("click",()=>currentUser?logout():showAuth("login"));$("#messagesButton").addEventListener("click",openInbox);
  $("#chatForm").addEventListener("submit",sendMessage);
  $("#inboxList").addEventListener("click",(event)=>{const item=event.target.closest("[data-conversation-id]");if(item)openExistingConversation(item.dataset.conversationId,item.dataset.listingId);});
  $("#mobileMenu").addEventListener("click",()=>{const nav=$(".main-nav");nav.classList.toggle("open");$("#mobileMenu").setAttribute("aria-expanded",String(nav.classList.contains("open")));});
  $$(".main-nav a").forEach((link)=>link.addEventListener("click",()=>$(".main-nav").classList.remove("open")));
}
initialize();

export const categories = [
  "Todo",
  "Ropa",
  "Abrigos",
  "Camisetas",
  "Pantalones",
  "Vestidos",
  "Calzado",
  "Bolsos",
  "Accesorios",
];

const photo = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=720&q=82`;

export const sampleProducts = [
  { id: "rv-101", title: "Cazadora vaquera oversize", brand: "Sin marca", category: "Abrigos", price: 32, condition: "Muy buen estado", size: "M", seller: "laura.m", city: "Madrid", date: "2026-12-04", image: photo("photo-1543076447-215ad9ba6923") },
  { id: "rv-102", title: "Jersey de lana con cuello alto", brand: "Arket", category: "Camisetas", price: 28, condition: "Buen estado", size: "S", seller: "inescloset", city: "Barcelona", date: "2026-12-03", image: photo("photo-1576566588028-4147f3842f27") },
  { id: "rv-103", title: "Vaqueros rectos azul medio", brand: "Levi's", category: "Pantalones", price: 35, condition: "Muy buen estado", size: "38", seller: "marcos.v", city: "Valencia", date: "2026-12-02", image: photo("photo-1542272604-787c3835535d") },
  { id: "rv-104", title: "Vestido midi estampado", brand: "Mango", category: "Vestidos", price: 24, condition: "Buen estado", size: "M", seller: "lucia.segunda", city: "Sevilla", date: "2026-12-01", image: photo("photo-1595777457583-95e059d581b8") },
  { id: "rv-105", title: "Zapatillas blancas de piel", brand: "Sin marca", category: "Calzado", price: 39, condition: "Muy buen estado", size: "39", seller: "javi.street", city: "Bilbao", date: "2026-11-30", image: photo("photo-1542291026-7eec264c27ff") },
  { id: "rv-106", title: "Bolso bandolera negro", brand: "Parfois", category: "Bolsos", price: 19, condition: "Buen estado", size: "Única", seller: "paula.m", city: "Zaragoza", date: "2026-11-29", image: photo("photo-1553062407-98eeb64c6a62") },
  { id: "rv-107", title: "Gabardina beige clásica", brand: "Massimo Dutti", category: "Abrigos", price: 48, condition: "Muy buen estado", size: "L", seller: "ana.revive", city: "Madrid", date: "2026-11-28", image: photo("photo-1591047139829-d91aecb6caea") },
  { id: "rv-108", title: "Camiseta de algodón crudo", brand: "COS", category: "Camisetas", price: 14, condition: "Como nuevo", size: "S", seller: "martin.f", city: "A Coruña", date: "2026-11-27", image: photo("photo-1521572163474-6864f9cf17ab") },
  { id: "rv-109", title: "Pantalón de pana color teja", brand: "Vintage", category: "Pantalones", price: 22, condition: "Buen estado", size: "40", seller: "alba.vintage", city: "Granada", date: "2026-11-26", image: photo("photo-1473966968600-fa801b869a1a") },
  { id: "rv-110", title: "Vestido negro de tirantes", brand: "Zara", category: "Vestidos", price: 18, condition: "Muy buen estado", size: "S", seller: "nuria.st", city: "Málaga", date: "2026-11-25", image: photo("photo-1539008835657-9e8e9680c956") },
  { id: "rv-111", title: "Botines de piel marrón", brand: "Camper", category: "Calzado", price: 44, condition: "Buen estado", size: "38", seller: "elena.moda", city: "Valladolid", date: "2026-11-24", image: photo("photo-1608256246200-53e635b5b65f") },
  { id: "rv-112", title: "Bolso pequeño de hombro", brand: "Vintage", category: "Bolsos", price: 26, condition: "Muy buen estado", size: "Única", seller: "irene.c", city: "Alicante", date: "2026-11-23", image: photo("photo-1584917865442-de89df76afd3") },
  { id: "rv-113", title: "Bufanda de lana a cuadros", brand: "Bimba y Lola", category: "Accesorios", price: 17, condition: "Como nuevo", size: "Única", seller: "sofia.garcia", city: "Oviedo", date: "2026-11-22", image: photo("photo-1601924994987-69e26d50dc26") },
  { id: "rv-114", title: "Gafas de sol carey", brand: "Vintage", category: "Accesorios", price: 16, condition: "Buen estado", size: "Única", seller: "alex.r", city: "Barcelona", date: "2026-11-21", image: photo("photo-1511499767150-a48a237f0083") },
  { id: "rv-115", title: "Chaqueta acolchada verde", brand: "The North Face", category: "Abrigos", price: 55, condition: "Muy buen estado", size: "M", seller: "dani.outdoor", city: "Pamplona", date: "2026-11-20", image: photo("photo-1544923246-77307dd654cb") },
  { id: "rv-116", title: "Camisa de lino azul", brand: "Uniqlo", category: "Camisetas", price: 20, condition: "Como nuevo", size: "L", seller: "carlos.r", city: "Santander", date: "2026-11-19", image: photo("photo-1603252109303-2751441dd157") },
  { id: "rv-117", title: "Falda plisada verde oliva", brand: "Mango", category: "Vestidos", price: 21, condition: "Muy buen estado", size: "M", seller: "clara.ropa", city: "Murcia", date: "2026-11-18", image: photo("photo-1583496661160-fb5886a0aaaa") },
  { id: "rv-118", title: "Cinturón de piel negro", brand: "Vintage", category: "Accesorios", price: 12, condition: "Buen estado", size: "90 cm", seller: "rocio.v", city: "Córdoba", date: "2026-11-17", image: photo("photo-1624222247344-550fb8b1c6b7") },
];

function normalize(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es-ES")
    .trim();
}

export function filterProducts(products, { query = "", category = "Todo", sort = "recent" } = {}) {
  const search = normalize(query);
  const selectedCategory = normalize(category);
  const result = products.filter((product) => {
    const matchesCategory = !selectedCategory || selectedCategory === "todo" || normalize(product.category) === selectedCategory;
    const haystack = normalize(`${product.title} ${product.brand} ${product.category} ${product.size} ${product.city}`);
    return matchesCategory && (!search || haystack.includes(search));
  });

  if (sort === "price-asc") result.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") result.sort((a, b) => b.price - a.price);
  else result.sort((a, b) => b.date.localeCompare(a.date));
  return result;
}

const DEFAULT_ESTIMATES = {
  Ropa: [12, 24, 42],
  Abrigos: [22, 38, 65],
  Camisetas: [8, 15, 28],
  Pantalones: [14, 25, 45],
  Vestidos: [16, 29, 52],
  Calzado: [18, 32, 60],
  Bolsos: [15, 30, 58],
  Accesorios: [6, 14, 30],
};

const ITEM_HINTS = [
  { words: ["camiseta", "tee", "t-shirt"], title: "Camiseta de segunda mano", category: "Camisetas" },
  { words: ["jersey", "sueter", "sweater"], title: "Jersey de punto", category: "Ropa" },
  { words: ["abrigo", "coat"], title: "Abrigo de segunda mano", category: "Abrigos" },
  { words: ["chaqueta", "jacket"], title: "Chaqueta de segunda mano", category: "Abrigos" },
  { words: ["pantalon", "jean", "vaquero", "jeans"], title: "Pantalón de segunda mano", category: "Pantalones" },
  { words: ["vestido", "dress"], title: "Vestido de segunda mano", category: "Vestidos" },
  { words: ["zapatilla", "sneaker", "zapato", "shoe"], title: "Calzado de segunda mano", category: "Calzado" },
  { words: ["bolso", "bag"], title: "Bolso de segunda mano", category: "Bolsos" },
  { words: ["gafas", "sunglasses"], title: "Gafas de segunda mano", category: "Accesorios" },
  { words: ["bufanda", "scarf"], title: "Bufanda de segunda mano", category: "Accesorios" },
];

const normalize = (value = "") => value
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase();

/**
 * Returns a conservative, illustrative EUR range for the front-end demo.
 * This is not a market valuation; production pricing needs reliable sold-item data.
 */
export function estimatePrice(category = "Ropa", condition = "Buen estado") {
  const [minBase, midBase, maxBase] = DEFAULT_ESTIMATES[category] || DEFAULT_ESTIMATES.Ropa;
  const multipliers = {
    "Como nuevo": 1.18,
    "Muy bueno": 1.08,
    "Buen estado": 1,
    Aceptable: 0.78,
  };
  const multiplier = multipliers[condition] || 1;
  const euro = (amount) => Math.max(3, Math.round((amount * multiplier) / 2) * 2);
  return {
    min: euro(minBase),
    recommended: euro(midBase),
    max: euro(maxBase),
    currency: "EUR",
    confidence: "baja",
    notice: "Estimación de demostración por categoría y estado. Revísala antes de publicar.",
  };
}

/**
 * Builds editable listing suggestions after an upload.
 * No image recognition is performed in this demo: only the filename and selected
 * category are used, so the interface must present these as suggestions to review.
 */
export async function analyzeListing(file, selectedCategory = "Ropa") {
  const fileName = typeof file?.name === "string" ? file.name : "";
  const normalizedName = normalize(fileName);
  const hint = ITEM_HINTS.find((item) => item.words.some((word) => normalizedName.includes(normalize(word))));
  const category = selectedCategory || hint?.category || "Ropa";
  const title = hint?.title || (category === "Accesorios" ? "Accesorio de segunda mano" : `${category} de segunda mano`);
  const condition = "Buen estado";

  return {
    title,
    category,
    brand: "Sin marca / por confirmar",
    condition,
    description: `${title}. En buen estado. Revisa y completa los detalles antes de publicar.`,
    priceEstimate: estimatePrice(category, condition),
    confidence: "baja",
    notice: "Demo: no analizamos visualmente la foto. La sugerencia usa el nombre del archivo y la categoría elegida; confirma o edita todos los datos.",
  };
}

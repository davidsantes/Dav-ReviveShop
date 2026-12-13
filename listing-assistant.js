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
 * Builds a simple local fallback when automatic image recognition is unavailable.
 * It uses only the filename and selected category, never visual image contents.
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
    confidence: "baja",
    notice: "Sugerencia local basada en el nombre del archivo; revisa todos los campos.",
  };
}

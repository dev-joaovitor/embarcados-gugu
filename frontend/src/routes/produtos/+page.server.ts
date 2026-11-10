// export async function load({ fetch, url }) {
//   const backendUrl = process.env.INTERNAL_API_URL || "http://backend:3001";
//   const q = url.searchParams.get("q") || "";
//   const category = url.searchParams.get("category") || "";
//   const minPrice = url.searchParams.get("minPrice") || "";
//   const maxPrice = url.searchParams.get("maxPrice") || "";
//   const page = url.searchParams.get("page") || "1";
//
//   const queryParams = new URLSearchParams();
//   if (q) queryParams.set("q", q);
//   if (category) queryParams.set("category", category);
//   if (minPrice) queryParams.set("minPrice", minPrice);
//   if (maxPrice) queryParams.set("maxPrice", maxPrice);
//   queryParams.set("page", page);
//
//   let products = [];
//   let categories = [];
//   let total = 0;
//   let totalPages = 1;
//   let currentPage = 1;
//
//   try {
//     const [prodRes, catRes] = await Promise.all([
//       fetch(`${backendUrl}/api/products?${queryParams.toString()}`),
//       fetch(`${backendUrl}/api/products/categories`),
//     ]);
//
//     if (prodRes.ok) {
//       const data = await prodRes.json();
//       products = data.products ?? [];
//       total = data.total ?? 0;
//       totalPages = data.totalPages ?? 1;
//       currentPage = data.page ?? 1;
//     }
//     if (catRes.ok) categories = await catRes.json();
//   } catch (err) {
//     console.warn("Could not load products list", err);
//   }
//
//   return {
//     products,
//     categories,
//     total,
//     totalPages,
//     currentPage,
//     query: q,
//     selectedCategory: category,
//     minPrice: minPrice ? (parseInt(minPrice, 10) / 100).toString() : "",
//     maxPrice: maxPrice ? (parseInt(maxPrice, 10) / 100).toString() : "",
//   };
// }

export async function load({ fetch, url }) {
  const backendUrl = process.env.INTERNAL_API_URL || "http://backend:3001";
  const q = url.searchParams.get("q") || "";
  const category = url.searchParams.get("category") || "";
  const minPrice = url.searchParams.get("minPrice") || "";
  const maxPrice = url.searchParams.get("maxPrice") || "";
  const page = url.searchParams.get("page") || "1";

  const queryParams = new URLSearchParams();
  if (q) queryParams.set("q", q);
  if (category) queryParams.set("category", category);
  if (minPrice) queryParams.set("minPrice", minPrice);
  if (maxPrice) queryParams.set("maxPrice", maxPrice);
  queryParams.set("page", page);

  let products = [];
  let categories = [];
  let total = 0;
  let totalPages = 1;
  let currentPage = 1;

  try {
    const [prodRes, catRes] = await Promise.all([
      fetch(`${backendUrl}/api/products?${queryParams.toString()}`),
      fetch(`${backendUrl}/api/products/categories`),
    ]);

    if (prodRes.ok) {
      const data = await prodRes.json();
      // The search service returns 'hits', fallback to 'products' to be safe
      products = data.hits ?? data.products ?? [];
      
      // Enforce numerical types to prevent string concatenation in pagination math
      total = Number(data.total) || 0;
      totalPages = Number(data.totalPages) || 1;
      currentPage = Number(data.page) || 1;
    }
    if (catRes.ok) categories = await catRes.json();
  } catch (err) {
    console.warn("Could not load products list", err);
  }

  return {
    products,
    categories,
    total,
    totalPages,
    currentPage,
    query: q,
    selectedCategory: category,
    minPrice: minPrice ? (parseInt(minPrice, 10) / 100).toString() : "",
    maxPrice: maxPrice ? (parseInt(maxPrice, 10) / 100).toString() : "",
  };
}

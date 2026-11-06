// Demo price data (₹). Prices are illustrative sample data for the prototype.
window.CW_DATA = (function () {
  const stores = [
    { id: "bb", name: "BigBasket", color: "#84c225", fee: 30, freeAbove: 500, eta: "Tomorrow, 7–9 AM" },
    { id: "bl", name: "Blinkit", color: "#f8cb46", fee: 30, freeAbove: 499, eta: "10 minutes" },
    { id: "jm", name: "JioMart", color: "#0078ad", fee: 25, freeAbove: 399, eta: "Same day" },
    { id: "dm", name: "DMart Ready", color: "#1d9a5b", fee: 49, freeAbove: 699, eta: "Next day" }
  ];

  // prices: [bb, bl, jm, dm]; null = out of stock. health: 1 (poor) – 5 (great)
  const products = [
    { id: "milk", name: "Toned Milk", unit: "1 L", cat: "Dairy", health: 4, prices: [68, 53, 62, 64], tags: ["milk", "doodh"] },
    { id: "curd", name: "Curd", unit: "400 g", cat: "Dairy", health: 4, prices: [45, 33, 38, 40], tags: ["curd", "dahi", "yogurt", "yoghurt"] },
    { id: "paneer", name: "Paneer", unit: "200 g", cat: "Dairy", health: 4, prices: [90, 71, 85, 82], tags: ["paneer", "cottage cheese"] },
    { id: "butter", name: "Butter", unit: "100 g", cat: "Dairy", health: 2, prices: [58, 47, 56, 55], tags: ["butter", "makhan"], swap: "peanutbutter" },
    { id: "peanutbutter", name: "Peanut Butter (no sugar)", unit: "340 g", cat: "Dairy", health: 4, prices: [150, 116, 140, 135], tags: ["peanut butter"] },
    { id: "eggs", name: "Eggs", unit: "12 pcs", cat: "Protein", health: 5, prices: [84, 64, 74, 78], tags: ["egg", "eggs", "anda", "ande"] },
    { id: "chicken", name: "Chicken Breast", unit: "500 g", cat: "Protein", health: 5, prices: [160, 129, 150, null], tags: ["chicken", "murgh"] },
    { id: "dal", name: "Toor Dal", unit: "1 kg", cat: "Staples", health: 5, prices: [165, 175, 129, 150], tags: ["dal", "daal", "toor", "lentils", "arhar"] },
    { id: "whitebread", name: "White Bread", unit: "400 g", cat: "Bakery", health: 2, prices: [45, 50, 33, 40], tags: ["bread", "white bread", "pav"], swap: "brownbread" },
    { id: "brownbread", name: "Brown Bread", unit: "400 g", cat: "Bakery", health: 4, prices: [55, 58, 41, 48], tags: ["brown bread", "wheat bread"] },
    { id: "rice", name: "Basmati Rice", unit: "1 kg", cat: "Staples", health: 3, prices: [145, 160, 110, 128], tags: ["rice", "chawal", "basmati"], swap: "brownrice" },
    { id: "brownrice", name: "Brown Rice", unit: "1 kg", cat: "Staples", health: 5, prices: [160, 175, 125, 145], tags: ["brown rice"] },
    { id: "atta", name: "Whole Wheat Atta", unit: "5 kg", cat: "Staples", health: 4, prices: [260, 275, 202, 235], tags: ["atta", "flour", "wheat flour", "aata"] },
    { id: "sugar", name: "Sugar", unit: "1 kg", cat: "Staples", health: 1, prices: [48, 52, 38, 44], tags: ["sugar", "cheeni", "chini"], swap: "jaggery" },
    { id: "jaggery", name: "Jaggery", unit: "1 kg", cat: "Staples", health: 3, prices: [75, 80, 58, 68], tags: ["jaggery", "gud", "gur"] },
    { id: "oil", name: "Sunflower Oil", unit: "1 L", cat: "Staples", health: 2, prices: [155, 165, 122, 142], tags: ["oil", "sunflower oil", "cooking oil", "tel"], swap: "mustardoil" },
    { id: "mustardoil", name: "Cold-pressed Mustard Oil", unit: "1 L", cat: "Staples", health: 4, prices: [170, 180, 138, 160], tags: ["mustard oil", "sarson"] },
    { id: "tomato", name: "Tomato", unit: "1 kg", cat: "Fruits & Veg", health: 5, prices: [26, 45, 36, 34], tags: ["tomato", "tomatoes", "tamatar"] },
    { id: "onion", name: "Onion", unit: "1 kg", cat: "Fruits & Veg", health: 5, prices: [24, 40, 32, 30], tags: ["onion", "onions", "pyaz", "pyaaz"] },
    { id: "potato", name: "Potato", unit: "1 kg", cat: "Fruits & Veg", health: 4, prices: [21, 34, 24, 26], tags: ["potato", "potatoes", "aloo", "alu"] },
    { id: "banana", name: "Banana", unit: "12 pcs", cat: "Fruits & Veg", health: 5, prices: [41, 48, 55, 52], tags: ["banana", "bananas", "kela"] },
    { id: "apple", name: "Apple (Shimla)", unit: "1 kg", cat: "Fruits & Veg", health: 5, prices: [142, 195, 170, 165], tags: ["apple", "apples", "seb"] },
    { id: "spinach", name: "Spinach", unit: "250 g", cat: "Fruits & Veg", health: 5, prices: [15, 30, 22, null], tags: ["spinach", "palak"] },
    { id: "chips", name: "Potato Chips", unit: "52 g", cat: "Snacks", health: 1, prices: [15, 20, 20, 13], tags: ["chips", "crisps", "lays"], swap: "makhana" },
    { id: "makhana", name: "Roasted Makhana", unit: "100 g", cat: "Snacks", health: 5, prices: [120, 130, 110, 90], tags: ["makhana", "fox nuts"] },
    { id: "biscuits", name: "Cream Biscuits", unit: "300 g", cat: "Snacks", health: 1, prices: [60, 62, 55, 45], tags: ["biscuit", "biscuits", "cookies"], swap: "oats" },
    { id: "oats", name: "Rolled Oats", unit: "1 kg", cat: "Staples", health: 5, prices: [190, 199, 146, 170], tags: ["oats", "oatmeal"] },
    { id: "noodles", name: "Instant Noodles", unit: "4-pack", cat: "Snacks", health: 1, prices: [46, 60, 52, 40], tags: ["noodles", "maggi", "instant noodles"], swap: "milletnoodles" },
    { id: "milletnoodles", name: "Millet Noodles", unit: "4-pack", cat: "Snacks", health: 4, prices: [80, 85, 75, 62], tags: ["millet noodles"] },
    { id: "cola", name: "Cola", unit: "750 ml", cat: "Beverages", health: 1, prices: [40, 40, 34, 29], tags: ["cola", "coke", "pepsi", "soft drink", "soda"], swap: "coconut" },
    { id: "coconut", name: "Tender Coconut Water", unit: "200 ml", cat: "Beverages", health: 5, prices: [45, 50, 42, 34], tags: ["coconut water", "nariyal"] },
    { id: "tea", name: "Tea Leaves", unit: "250 g", cat: "Beverages", health: 3, prices: [140, 150, 130, 108], tags: ["tea", "chai", "chai patti"] },
    { id: "coffee", name: "Instant Coffee", unit: "100 g", cat: "Beverages", health: 3, prices: [290, 310, 275, 228], tags: ["coffee"] },
    { id: "detergent", name: "Detergent Powder", unit: "1 kg", cat: "Household", health: 3, prices: [120, 130, 110, 90], tags: ["detergent", "surf", "washing powder"] },
    { id: "soap", name: "Bath Soap", unit: "4-pack", cat: "Household", health: 3, prices: [150, 160, 140, 116], tags: ["soap", "sabun"] },
    { id: "toothpaste", name: "Toothpaste", unit: "150 g", cat: "Household", health: 3, prices: [100, 105, 95, 79], tags: ["toothpaste", "colgate"] }
  ];

  const byId = {};
  products.forEach(p => (byId[p.id] = p));

  function findProduct(text) {
    const q = text.toLowerCase().trim();
    if (!q) return null;
    let best = null, bestScore = 0;
    for (const p of products) {
      for (const t of [p.name.toLowerCase(), ...p.tags]) {
        let score = 0;
        if (q === t) score = 100 + t.length;
        else if (new RegExp("\\b" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(q)) score = 50 + t.length;
        else if (t.startsWith(q) && q.length >= 4) score = 20 + q.length;
        if (score > bestScore) { bestScore = score; best = p; }
      }
    }
    return best;
  }

  function cheapest(p) {
    let idx = -1;
    p.prices.forEach((v, i) => { if (v != null && (idx < 0 || v < p.prices[idx])) idx = i; });
    return { store: stores[idx], price: p.prices[idx], index: idx };
  }

  return { stores, products, byId, findProduct, cheapest };
})();

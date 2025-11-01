// ----------------------
// queryParser.js (Final Version)
// ----------------------

export function parseUserQuery(query) {
  if (!query) return { city: null, bhk: null, price: null };

  const text = query.toLowerCase();

  // ----------------------
  // 1️⃣ Extract BHK type
  // ----------------------
  let bhk = null;
  const bhkMatch = text.match(/(\d+)\s*bhk/);
  if (bhkMatch) {
    bhk = `${bhkMatch[1]}BHK`;
  }

  // ----------------------
  // 2️⃣ Extract Price (supports "cr", "lakh", "lac", "k")
  // ----------------------
  let price = null;
  const priceMatch = text.match(/(?:₹|rs\.?|under|below)?\s*([\d\.]+)\s*(cr|crore|l|lac|lakh|k)?/);

  if (priceMatch) {
    const num = parseFloat(priceMatch[1]);
    const unit = priceMatch[2];

    if (unit?.includes("cr") || unit?.includes("crore")) {
      price = num * 10000000;
    } else if (unit?.includes("l") || unit?.includes("lac") || unit?.includes("lakh")) {
      price = num * 100000;
    } else if (unit?.includes("k")) {
      price = num * 1000;
    } else if (num > 1000) {
      // assume it's already rupees
      price = num;
    }
  }

  // ----------------------
  // 3️⃣ Extract City (simple keyword lookup)
  // ----------------------
  const cities = [
    "pune",
    "mumbai",
    "bangalore",
    "bengaluru",
    "hyderabad",
    "chennai",
    "delhi",
    "gurgaon",
    "noida",
    "kolkata",
    "ahmedabad",
  ];

  let city = null;
  for (const c of cities) {
    if (text.includes(c)) {
      city = c;
      break;
    }
  }

  // ----------------------
  // 4️⃣ Return Parsed Query
  // ----------------------
  return {
    city,
    bhk,
    price,
  };
}

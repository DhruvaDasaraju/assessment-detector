// Simulated Swiggy MCP client.
// The prototype talks to this object exactly as it would talk to a real
// Swiggy MCP server (search_restaurants, search_menu, place_order, track_order).
// To go live, swap the bodies of these functions for real MCP tool calls;
// nothing else in the app needs to change.

const RESTAURANTS = [
  { id: "r1", name: "Campus Tiffin House", cuisine: "South Indian", rating: 4.4, eta: 18, fee: 15, veg: true },
  { id: "r2", name: "Hostel Gate Biryani", cuisine: "Biryani", rating: 4.3, eta: 28, fee: 25, veg: false },
  { id: "r3", name: "Roll Republic", cuisine: "Rolls & Wraps", rating: 4.1, eta: 22, fee: 20, veg: false },
  { id: "r4", name: "Annapurna Thali", cuisine: "North Indian", rating: 4.5, eta: 25, fee: 20, veg: true },
  { id: "r5", name: "Midnight Maggi Point", cuisine: "Snacks", rating: 4.0, eta: 15, fee: 10, veg: true },
  { id: "r6", name: "Bowl Theory", cuisine: "Healthy Bowls", rating: 4.2, eta: 26, fee: 25, veg: false },
  { id: "r7", name: "Desi Chinese Co.", cuisine: "Indo-Chinese", rating: 4.0, eta: 24, fee: 20, veg: false },
  { id: "r8", name: "Juice & Sandwich Lab", cuisine: "Cafe", rating: 4.3, eta: 16, fee: 15, veg: true },
  { id: "r9", name: "Pizza Corner 99", cuisine: "Pizza", rating: 3.9, eta: 30, fee: 30, veg: false },
  { id: "r10", name: "Ghar Ka Khana", cuisine: "Home-style", rating: 4.6, eta: 32, fee: 20, veg: false },
];

const MENU = [
  // breakfast
  { id: "m1", r: "r1", name: "Idli Vada (2+1)", price: 55, veg: true, slot: ["breakfast"], kcal: 320, tag: "Filling" },
  { id: "m2", r: "r1", name: "Masala Dosa", price: 75, veg: true, slot: ["breakfast", "dinner"], kcal: 410 },
  { id: "m3", r: "r1", name: "Pongal + Chutney", price: 60, veg: true, slot: ["breakfast"], kcal: 380 },
  { id: "m4", r: "r8", name: "Veg Grilled Sandwich", price: 70, veg: true, slot: ["breakfast", "snack"], kcal: 350 },
  { id: "m5", r: "r8", name: "Banana Oats Smoothie", price: 85, veg: true, slot: ["breakfast"], kcal: 290, tag: "Healthy" },
  { id: "m6", r: "r8", name: "Egg Bhurji Sandwich", price: 80, veg: false, slot: ["breakfast", "snack"], kcal: 400 },
  { id: "m7", r: "r10", name: "Aloo Paratha + Curd", price: 70, veg: true, slot: ["breakfast"], kcal: 450, tag: "Filling" },
  // lunch / dinner
  { id: "m8", r: "r4", name: "Mini Veg Thali", price: 99, veg: true, slot: ["lunch", "dinner"], kcal: 620, tag: "Best value" },
  { id: "m9", r: "r4", name: "Full Veg Thali", price: 149, veg: true, slot: ["lunch", "dinner"], kcal: 820 },
  { id: "m10", r: "r4", name: "Rajma Chawal", price: 110, veg: true, slot: ["lunch", "dinner"], kcal: 560 },
  { id: "m11", r: "r2", name: "Chicken Dum Biryani", price: 199, veg: false, slot: ["lunch", "dinner"], kcal: 780 },
  { id: "m12", r: "r2", name: "Egg Biryani", price: 149, veg: false, slot: ["lunch", "dinner"], kcal: 690 },
  { id: "m13", r: "r2", name: "Veg Biryani (Half)", price: 109, veg: true, slot: ["lunch", "dinner"], kcal: 540 },
  { id: "m14", r: "r3", name: "Paneer Tikka Roll", price: 110, veg: true, slot: ["lunch", "dinner", "snack"], kcal: 480 },
  { id: "m15", r: "r3", name: "Chicken Kathi Roll", price: 125, veg: false, slot: ["lunch", "dinner", "snack"], kcal: 510 },
  { id: "m16", r: "r3", name: "Double Egg Roll", price: 85, veg: false, slot: ["lunch", "dinner", "snack"], kcal: 430, tag: "Best value" },
  { id: "m17", r: "r6", name: "Chicken Rice Bowl", price: 159, veg: false, slot: ["lunch", "dinner"], kcal: 590, tag: "High protein" },
  { id: "m18", r: "r6", name: "Paneer Quinoa Bowl", price: 169, veg: true, slot: ["lunch", "dinner"], kcal: 520, tag: "Healthy" },
  { id: "m19", r: "r7", name: "Veg Fried Rice", price: 99, veg: true, slot: ["lunch", "dinner"], kcal: 560 },
  { id: "m20", r: "r7", name: "Chilli Chicken + Rice", price: 169, veg: false, slot: ["lunch", "dinner"], kcal: 720 },
  { id: "m21", r: "r7", name: "Hakka Noodles", price: 95, veg: true, slot: ["lunch", "dinner", "snack"], kcal: 520 },
  { id: "m22", r: "r10", name: "Dal Rice + Sabzi", price: 89, veg: true, slot: ["lunch", "dinner"], kcal: 580, tag: "Best value" },
  { id: "m23", r: "r10", name: "Chicken Curry + 3 Roti", price: 159, veg: false, slot: ["lunch", "dinner"], kcal: 690 },
  { id: "m24", r: "r9", name: "Margherita (Regular)", price: 129, veg: true, slot: ["dinner", "snack"], kcal: 640 },
  { id: "m25", r: "r9", name: "Chicken Pizza (Regular)", price: 189, veg: false, slot: ["dinner"], kcal: 720 },
  // snacks / late night
  { id: "m26", r: "r5", name: "Cheese Maggi", price: 60, veg: true, slot: ["snack"], kcal: 420 },
  { id: "m27", r: "r5", name: "Masala Maggi", price: 45, veg: true, slot: ["snack"], kcal: 360, tag: "Cheapest" },
  { id: "m28", r: "r5", name: "Bread Omelette", price: 50, veg: false, slot: ["snack", "breakfast"], kcal: 380 },
  { id: "m29", r: "r8", name: "Cold Coffee", price: 65, veg: true, slot: ["snack"], kcal: 250 },
  { id: "m30", r: "r5", name: "Samosa (2) + Chai", price: 40, veg: true, slot: ["snack"], kcal: 330, tag: "Cheapest" },
  { id: "m31", r: "r1", name: "Curd Rice", price: 60, veg: true, slot: ["lunch", "dinner"], kcal: 420 },
  { id: "m32", r: "r1", name: "Lemon Rice + Papad", price: 55, veg: true, slot: ["lunch"], kcal: 450, tag: "Cheapest" },
  { id: "m33", r: "r10", name: "Mini Veg Meals", price: 79, veg: true, slot: ["lunch", "dinner"], kcal: 600, tag: "Best value" },
  { id: "m34", r: "r4", name: "Chole Rice", price: 80, veg: true, slot: ["lunch", "dinner"], kcal: 590 },
  { id: "m35", r: "r7", name: "Egg Fried Rice", price: 89, veg: false, slot: ["lunch", "dinner"], kcal: 610, tag: "High protein" },
  { id: "m36", r: "r3", name: "Aloo Tikki Wrap", price: 70, veg: true, slot: ["lunch", "snack"], kcal: 430 },
];

const delay = (ms) => new Promise((res) => setTimeout(res, ms));
let orderSeq = 4120;

const SwiggyMCP = {
  async search_restaurants() {
    await delay(150);
    return RESTAURANTS.slice();
  },

  // Returns menu items (with restaurant info joined in) that fit the filters.
  async search_menu({ query = "", maxPrice = Infinity, vegOnly = false, slot = null } = {}) {
    await delay(250 + Math.random() * 250);
    const q = query.trim().toLowerCase();
    return MENU.filter((m) => {
      const r = RESTAURANTS.find((x) => x.id === m.r);
      if (vegOnly && !m.veg) return false;
      if (slot && !m.slot.includes(slot)) return false;
      if (m.price + r.fee > maxPrice) return false;
      if (q && !(m.name + " " + r.name + " " + r.cuisine).toLowerCase().includes(q)) return false;
      return true;
    }).map((m) => ({ ...m, restaurant: RESTAURANTS.find((x) => x.id === m.r) }));
  },

  async get_item(id) {
    const m = MENU.find((x) => x.id === id);
    return m ? { ...m, restaurant: RESTAURANTS.find((x) => x.id === m.r) } : null;
  },

  async place_order({ items, paymentMethod }) {
    await delay(700);
    orderSeq += 1;
    return { orderId: "SWG" + orderSeq, status: "PLACED", paymentMethod, items };
  },

  // Simulated live tracking; calls onUpdate with each status.
  async track_order(orderId, onUpdate) {
    const steps = ["Order placed", "Restaurant is preparing", "Out for delivery", "Delivered"];
    for (let i = 0; i < steps.length; i++) {
      onUpdate(i, steps[i]);
      if (i < steps.length - 1) await delay(1600);
    }
  },
};

window.SwiggyMCP = SwiggyMCP;

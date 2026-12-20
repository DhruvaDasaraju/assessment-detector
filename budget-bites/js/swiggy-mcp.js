// Swiggy MCP client for the prototype.
// Search uses a snapshot of real Swiggy listings (below). Ordering and tracking are
// simulated: no cart is created and nothing is ordered on Swiggy. In production these
// functions call the Swiggy MCP tools of the same purpose from a backend, after the
// student signs in to Swiggy: search_menu, search_restaurants, update_food_cart,
// place_food_order, track_food_order.

// Real listings fetched through the Swiggy MCP server (search_menu, search_restaurants)
// on 20 Dec 2026 for a student hostel in east Bengaluru. Names, dish prices, ratings,
// distances and delivery times are Swiggy's. Swiggy shows delivery fees only at checkout,
// so `fee` is an estimate from distance (up to 1.5 km: ₹20, up to 3 km: ₹30, beyond: ₹40).
// Prices change; refresh this snapshot with the same MCP calls before a demo.
const estFee = (km) => (km <= 1.5 ? 20 : km <= 3 ? 30 : 40);
const RESTAURANTS = [
  { id: "424658", name: "Asha Tiffins", cuisine: "South Indian, Chinese", rating: 4.4, eta: 14, km: 1.0 },
  { id: "636313", name: "The Rameshwaram Cafe", cuisine: "South Indian", rating: 4.5, eta: 22, km: 1.5 },
  { id: "921147", name: "TMC - The Mysore Cafe", cuisine: "South Indian", rating: 4.4, eta: 17, km: 1.4 },
  { id: "1015499", name: "Cafe Amudham", cuisine: "South Indian", rating: 4.3, eta: 15, km: 1.8 },
  { id: "1170032", name: "Kanchivaram Cafe", cuisine: "South Indian", rating: 4.2, eta: 24, km: 3.0 },
  { id: "1450607", name: "Chola Tiffin House", cuisine: "South Indian", rating: 4.3, eta: 29, km: 4.8 },
  { id: "589436", name: "The Spicy Sambar", cuisine: "South Indian", rating: 4.2, eta: 21, km: 3.0 },
  { id: "85469", name: "Ramdev Sagar", cuisine: "North & South Indian", rating: 4.1, eta: 20, km: 2.0 },
  { id: "7317", name: "Chakh Le India", cuisine: "Thalis, Rolls", rating: 3.8, eta: 19, km: 2.3 },
  { id: "307988", name: "Mithila Bhojanalaya", cuisine: "Indian", rating: 3.9, eta: 23, km: 2.4 },
  { id: "1875", name: "Rekha Restaurant", cuisine: "North Indian, Bengali", rating: 4.1, eta: 19, km: 0.5 },
  { id: "1417366", name: "Thali Culture", cuisine: "Thalis, Home food", rating: 4.0, eta: 25, km: 2.1 },
  { id: "15896", name: "Mani's Dum Biryani", cuisine: "Biryani, Andhra", rating: 4.5, eta: 17, km: 2.2 },
  { id: "1284005", name: "Thalairaj Biryani", cuisine: "Biryani", rating: 4.2, eta: 13, km: 0.8 },
  { id: "456882", name: "Kolkata Roll Center", cuisine: "Rolls", rating: 4.1, eta: 17, km: 3.0 },
  { id: "1369113", name: "RollsKing", cuisine: "Rolls & Wraps", rating: 3.8, eta: 24, km: 2.7 },
].map((r) => ({ ...r, fee: estFee(r.km) }));

const B = ["breakfast"], LD = ["lunch", "dinner"], BLD = ["breakfast", "lunch", "dinner"], SN = ["snack"], LDS = ["lunch", "dinner", "snack"];
const MENU = [
  // breakfast / tiffin
  { id: "76516078", r: "424658", name: "2 Idly Vada", price: 99, veg: true, slot: B },
  { id: "76790938", r: "424658", name: "Masala Dosa", price: 85, veg: true, slot: [...B, "dinner"] },
  { id: "138463479", r: "636313", name: "Idli 2 Pcs", price: 105, veg: true, slot: B },
  { id: "104854831", r: "636313", name: "Ghee Pudi Idli", price: 175, veg: true, slot: B },
  { id: "135418326", r: "636313", name: "Butter Masala Dosa", price: 230, veg: true, slot: [...B, "dinner"] },
  { id: "146233728", r: "921147", name: "Rava Masala Dosa", price: 189, veg: true, slot: [...B, "dinner"] },
  { id: "173486478", r: "1015499", name: "Thatte Idli", price: 94, veg: true, slot: B },
  { id: "173486469", r: "1015499", name: "Ghee Masala Dosa", price: 227, veg: true, slot: [...B, "dinner"] },
  { id: "179671610", r: "1170032", name: "Idly Vada", price: 100, veg: true, slot: B },
  { id: "179671656", r: "1170032", name: "Masala Dosa", price: 140, veg: true, slot: [...B, "dinner"] },
  { id: "211078272", r: "1450607", name: "Idli Vada", price: 109, veg: true, slot: B },
  { id: "98043045", r: "589436", name: "Idly Vada", price: 110, veg: true, slot: B },
  { id: "98043114", r: "589436", name: "Masala Dosa", price: 150, veg: true, slot: [...B, "dinner"] },
  { id: "66951148", r: "85469", name: "Dosa Combo", price: 200, veg: true, slot: B },
  { id: "86513493", r: "7317", name: "Aloo Paratha", price: 79, veg: true, slot: BLD },
  { id: "196517510", r: "7317", name: "Aloo Paratha Box", price: 159, veg: true, slot: BLD },
  { id: "59227100", r: "307988", name: "Aloo Paratha", price: 109, veg: true, slot: BLD },
  // lunch / dinner
  { id: "76790917", r: "424658", name: "Curd Rice", price: 89, veg: true, slot: LD },
  { id: "76790935", r: "424658", name: "Veg Fried Rice", price: 159, veg: true, slot: LD },
  { id: "76790934", r: "424658", name: "Schezwan Fried Rice", price: 169, veg: true, slot: LD },
  { id: "107755367", r: "636313", name: "Curd Rice", price: 125, veg: true, slot: LD },
  { id: "146233655", r: "921147", name: "Curd Rice", price: 109, veg: true, slot: LD },
  { id: "146233710", r: "921147", name: "Veg Fried Rice", price: 229, veg: true, slot: LD },
  { id: "24125403", r: "85469", name: "Veg Fried Rice", price: 150, veg: true, slot: LD },
  { id: "206897173", r: "1417366", name: "Dal Aloo Chokha Signature Rice Thali", price: 162, veg: true, slot: LD },
  { id: "59227216", r: "307988", name: "Veg Special Thali", price: 219, veg: true, slot: LD },
  { id: "3309350", r: "1875", name: "Veg Thali", price: 180, veg: true, slot: LD },
  { id: "139422088", r: "15896", name: "Chicken Ipl Biryani", price: 239, veg: false, slot: LD },
  { id: "139422092", r: "15896", name: "Chicken Masaledar Biryani", price: 249, veg: false, slot: LD },
  { id: "190141320", r: "1284005", name: "Pepper Chicken Boneless Biryani (650 g)", price: 299, veg: false, slot: LD },
  { id: "1721257", r: "7317", name: "Paneer Roll", price: 99, veg: true, slot: LDS },
  { id: "80772044", r: "456882", name: "Double Egg Roll", price: 109, veg: false, slot: LDS },
  { id: "80772051", r: "456882", name: "Paneer Roll", price: 119, veg: true, slot: LDS },
  { id: "200492650", r: "1369113", name: "Double Egg Roll", price: 119, veg: false, slot: LDS },
  { id: "200492652", r: "1369113", name: "Triple Egg Roll", price: 135, veg: false, slot: LDS },
  // snacks
  { id: "86513477", r: "7317", name: "Single Egg Roll", price: 69, veg: false, slot: SN },
  { id: "78142221", r: "307988", name: "Plain Maggi", price: 99, veg: true, slot: SN },
].map((m) => ({ ...m, tag: m.price <= 90 ? "Budget pick" : RESTAURANTS.find((r) => r.id === m.r).rating >= 4.5 ? "Top rated" : undefined }));

const delay = (ms) => new Promise((res) => setTimeout(res, ms));
let orderSeq = 4120; // simulated order numbers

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

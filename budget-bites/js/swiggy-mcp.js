// Swiggy MCP client for the prototype.
// Search reads a snapshot of real Swiggy listings (js/swiggy-data.js).
// Ordering and tracking are always simulated: no cart is created and nothing is ordered.
// In production these functions call the Swiggy MCP tools of the same purpose from a backend,
// after the student signs in to Swiggy: search_menu, search_restaurants, update_food_cart,
// place_food_order, track_food_order.

// Swiggy shows delivery fees only at checkout, so `fee` is an estimate from distance
// (up to 1.5 km: ₹20, up to 3 km: ₹30, beyond or unknown: ₹30-40).
const estFee = (km) => (km == null ? 30 : km <= 1.5 ? 20 : km <= 3 ? 30 : 40);
const SNAP = window.SWIGGY_SNAPSHOT || { restaurants: [], menu: [] };
const RESTAURANTS = SNAP.restaurants.map((r) => ({ ...r, fee: estFee(r.km) }));
const R_BY_ID = Object.fromEntries(RESTAURANTS.map((r) => [r.id, r]));
const MENU = SNAP.menu.map((m) => ({
  ...m,
  tag: m.price <= 90 ? "Budget pick" : R_BY_ID[m.r].rating >= 4.5 ? "Top rated" : undefined,
}));
const M_BY_ID = Object.fromEntries(MENU.map((m) => [m.id, m]));

const delay = (ms) => new Promise((res) => setTimeout(res, ms));
const join = (m) => ({ ...m, restaurant: R_BY_ID[m.r] });
let orderSeq = 4120; // simulated order numbers

const SwiggyMCP = {
  restaurantCount: RESTAURANTS.length,
  dishCount: MENU.length,
  fetched: SNAP.fetched,

  async search_restaurants({ query = "", cuisine = "", vegOnly = false } = {}) {
    await delay(100);
    const q = query.trim().toLowerCase();
    return RESTAURANTS.filter((r) => {
      if (vegOnly && !r.veg) return false;
      if (cuisine && !r.cuisine.toLowerCase().includes(cuisine.toLowerCase())) return false;
      if (q && !(r.name + " " + r.cuisine).toLowerCase().includes(q)) return false;
      return true;
    }).map((r) => ({ ...r, dishes: MENU.filter((m) => m.r === r.id).length }));
  },

  get_restaurant(rid) { return R_BY_ID[rid] || null; },
  restaurant_menu(rid) { return MENU.filter((m) => m.r === rid).map(join); },

  // Returns menu items (with restaurant info joined in) that fit the filters.
  async search_menu({ query = "", maxPrice = Infinity, vegOnly = false, slot = null } = {}) {
    await delay(180 + Math.random() * 180);
    const q = query.trim().toLowerCase();
    return MENU.filter((m) => {
      const r = R_BY_ID[m.r];
      if (vegOnly && !m.veg) return false;
      if (slot && !m.slot.includes(slot)) return false;
      if (m.price + r.fee > maxPrice) return false;
      if (q && !(m.name + " " + r.name + " " + r.cuisine).toLowerCase().includes(q)) return false;
      return true;
    }).map(join);
  },

  async get_item(id) {
    const m = M_BY_ID[id];
    return m ? join(m) : null;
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

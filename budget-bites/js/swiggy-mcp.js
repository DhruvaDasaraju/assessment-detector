// Swiggy MCP client for the prototype.
// Search reads a snapshot of real Swiggy listings (js/swiggy-data.js). When the page runs as a
// claude.ai artifact and the viewer has the Swiggy MCP connector, `live_search` asks Swiggy
// directly with the viewer's own account (read-only tools: get_addresses, search_menu).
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

// ---- live Swiggy MCP (claude.ai artifact only) ----
let mcpP = null;
function mcpClient() {
  if (!mcpP) mcpP = window.claude?.use ? Promise.resolve(window.claude.use("mcp")).catch(() => null) : Promise.resolve(null);
  return mcpP;
}
const textBlocks = (res) => (res?.content || []).filter((b) => b.type === "text").map((b) => b.text);
// search_menu answers in text lines such as
// "1. Masala Dosa - ₹140 | Veg | 4.2★ | Kanchivaram Cafe (restaurantId: 1170032) (ID: 179671656)"
const MENU_LINE = /^\d+\.\s+(.+?)\s+-\s+₹([\d.]+)\s+\|\s+(Veg|Non-veg)\s+\|(?:\s+([\d.]+)★\s+\|)?\s+(.+?)\s+\(restaurantId:\s*(\d+)\)\s+\(ID:\s*(\d+)\)/gm;
// get_addresses answers in lines such as "1. [Label] ... (ID: abc_123)"
const ADDR_LINE = /^\d+\.\s+\[([^\]]+)\].*?\(ID:\s*([A-Za-z0-9_-]+)\)/gm;
let liveAddress = null;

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

  // ---- live, read-only ----
  async live_available() { return !!(await mcpClient()); },
  async live_addresses() {
    const mcp = await mcpClient();
    if (!mcp) return [];
    const res = await mcp.callTool("Swiggy MCP", "get_addresses", {});
    const list = [];
    for (const t of textBlocks(res)) for (const m of t.matchAll(ADDR_LINE)) list.push({ id: m[2], label: m[1] });
    return list;
  },
  setLiveAddress(id) { liveAddress = id; },
  hasLiveAddress() { return !!liveAddress; },
  async live_search({ query, vegOnly = false }) {
    const mcp = await mcpClient();
    if (!mcp || !liveAddress) throw new Error("Live search is not set up");
    const res = await mcp.callTool("Swiggy MCP", "search_menu", { query, addressId: liveAddress, ...(vegOnly ? { vegFilter: 1 } : {}) });
    const out = [];
    for (const t of textBlocks(res)) {
      for (const x of t.matchAll(MENU_LINE)) {
        const [, name, price, veg, rating, rname, rid, id] = x;
        // Register live items so the (simulated) cart and checkout can use them.
        if (!R_BY_ID[rid]) R_BY_ID[rid] = { id: rid, name: rname, cuisine: "", rating: rating ? +rating : 4, eta: null, km: null, img: "", veg: false, fee: estFee(null) };
        if (!M_BY_ID[id]) M_BY_ID[id] = { id, r: rid, name, price: Math.round(+price), veg: veg === "Veg", slot: ["breakfast", "lunch", "snack", "dinner"], live: true };
        out.push(join(M_BY_ID[id]));
      }
    }
    return out;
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

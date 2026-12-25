// Pure in-memory DisasterConnect application engine (no backend, no SQL, no disk/localStorage persistence).

const EARTH_RADIUS_KM = 6371.0;
const SEVERITY_RANK = { low: 1, medium: 2, high: 3, critical: 4 };
const URGENCY_POINTS = { low: 2.0, medium: 5.0, high: 9.0, critical: 12.0 };
const CATEGORY_CRITICALITY_POINTS = {
  medicine: 8.0,
  water: 7.0,
  shelter: 6.0,
  food: 5.0,
  clothes: 3.0,
};
const ZONE_SEVERITY_BOOST = { low: 2.0, medium: 4.0, high: 7.0, critical: 10.0 };

const RESOURCE_CATEGORIES = new Set(["food", "water", "medicine", "clothes", "shelter"]);
const URGENCY_LEVELS = new Set(["low", "medium", "high", "critical"]);
const DISASTER_TYPES = new Set(["flood", "cyclone", "earthquake", "fire", "landslide", "other"]);
const ZONE_SEVERITIES = new Set(["low", "medium", "high", "critical"]);
const ZONE_STATUSES = new Set(["active", "contained", "closed"]);
const VALID_DELIVERY_TRANSITIONS = {
  assigned: new Set(["picked_up", "failed"]),
  picked_up: new Set(["in_transit", "delivered", "failed"]),
  in_transit: new Set(["delivered", "failed"]),
};

function apiError(message, status = 400) {
  const err = new Error(message);
  err.response = { status, data: { message, error: message } };
  return err;
}

function nowIso() {
  return new Date().toISOString();
}

function todayStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (Number(deg) * Math.PI) / 180;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dPhi = toRad(Number(lat2) - Number(lat1));
  const dLambda = toRad(Number(lng2) - Number(lng1));
  const a =
    Math.sin(dPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

export function calculatePriorityScore({
  category,
  people_affected = 1,
  children_count = 0,
  elderly_count = 0,
  has_medical_emergency = false,
  reported_urgency = "medium",
  zone_severity = null,
  created_at = null,
}) {
  const people = Math.max(1, Number(people_affected) || 1);
  const kids = Math.max(0, Number(children_count) || 0);
  const elderly = Math.max(0, Number(elderly_count) || 0);

  let medicalPts = has_medical_emergency ? 25.0 : 0.0;
  if (has_medical_emergency && category === "medicine") {
    medicalPts += 5.0;
  }

  const weightedVuln = Math.min(people, kids) * 1.2 + Math.min(people, elderly) * 1.5;
  const vulnRatio = Math.min(1.0, (kids + elderly) / people);
  const vulnerabilityPts = Math.min(25.0, vulnRatio * 15.0 + Math.min(10.0, weightedVuln * 0.8));

  const urgencyPts = URGENCY_POINTS[reported_urgency] ?? 5.0;
  const categoryPts = CATEGORY_CRITICALITY_POINTS[category] ?? 4.0;
  const urgencyAndCategoryPts = Math.min(20.0, urgencyPts + categoryPts);

  const scalePts = Math.min(15.0, 4.5 * Math.log(1.0 + people));
  const zonePts = zone_severity ? ZONE_SEVERITY_BOOST[zone_severity] ?? 0.0 : 0.0;

  let agingPts = 0.0;
  if (created_at) {
    const elapsedHours = Math.max(0, (Date.now() - new Date(created_at).getTime()) / 3600000);
    agingPts = Math.min(10.0, elapsedHours * 0.5);
  }

  const totalScore =
    Math.round(
      Math.min(
        100.0,
        medicalPts + vulnerabilityPts + urgencyAndCategoryPts + scalePts + zonePts + agingPts
      ) * 100
    ) / 100;

  let tier = "low";
  if (totalScore >= 75.0) tier = "critical";
  else if (totalScore >= 50.0) tier = "high";
  else if (totalScore >= 25.0) tier = "medium";

  return {
    score: totalScore,
    tier,
    breakdown: {
      medical_emergency_pts: Math.round(medicalPts * 100) / 100,
      vulnerability_pts: Math.round(vulnerabilityPts * 100) / 100,
      urgency_and_category_pts: Math.round(urgencyAndCategoryPts * 100) / 100,
      scale_of_impact_pts: Math.round(scalePts * 100) / 100,
      disaster_zone_pts: Math.round(zonePts * 100) / 100,
      aging_escalation_pts: Math.round(agingPts * 100) / 100,
      total_score: totalScore,
    },
  };
}

function createInitialState() {
  const now = nowIso();
  const s = {
    counters: {
      users: 5,
      ngo_profiles: 2,
      volunteer_profiles: 1,
      disaster_zones: 2,
      emergency_requests: 3,
      ngo_inventory: 5,
      donations: 5,
      resource_matches: 0,
      deliveries: 0,
      notifications: 0,
    },
    currentUserId: null,
    users: [
      {
        id: 1,
        full_name: "Dr. Aarav Sharma",
        email: "admin@disasterconnect.org",
        password: "Admin@123",
        phone: "+91-98100-00001",
        role: "admin",
        is_active: true,
        is_verified: true,
        latitude: 19.076,
        longitude: 72.8777,
        address: "State Emergency Operations Center, Mumbai",
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        full_name: "Priya Nair",
        email: "citizen@disasterconnect.org",
        password: "Citizen@123",
        phone: "+91-98200-00002",
        role: "citizen",
        is_active: true,
        is_verified: true,
        latitude: 19.1136,
        longitude: 72.8697,
        address: "Andheri East Relief Camp, Mumbai",
        created_at: now,
        updated_at: now,
      },
      {
        id: 3,
        full_name: "Rohan Verma",
        email: "volunteer@disasterconnect.org",
        password: "Volunteer@123",
        phone: "+91-98300-00003",
        role: "volunteer",
        is_active: true,
        is_verified: true,
        latitude: 19.0596,
        longitude: 72.8295,
        address: "Bandra West Dispatch Point, Mumbai",
        created_at: now,
        updated_at: now,
      },
      {
        id: 4,
        full_name: "Meera Deshmukh",
        email: "ngo@disasterconnect.org",
        password: "Ngo@1234",
        phone: "+91-98400-00004",
        role: "ngo",
        is_active: true,
        is_verified: true,
        latitude: 19.0434,
        longitude: 72.8639,
        address: "Sion Relief Hub, Mumbai",
        created_at: now,
        updated_at: now,
      },
      {
        id: 5,
        full_name: "Karan Kulkarni",
        email: "medaid@disasterconnect.org",
        password: "Ngo@1234",
        phone: "+91-98500-00005",
        role: "ngo",
        is_active: true,
        is_verified: true,
        latitude: 19.1663,
        longitude: 72.8526,
        address: "Goregaon Medical Depot, Mumbai",
        created_at: now,
        updated_at: now,
      },
    ],
    volunteer_profiles: [
      {
        id: 1,
        user_id: 3,
        availability_status: "available",
        vehicle_type: "Utility Van",
        max_capacity_kg: 350,
        service_radius_km: 35,
        completed_deliveries: 4,
        created_at: now,
        updated_at: now,
      },
    ],
    ngo_profiles: [
      {
        id: 1,
        user_id: 4,
        organization_name: "Sahayata Relief Foundation",
        registration_number: "NGO-MH-2021-409",
        description: "Rapid food, clean drinking water, and emergency shelter distribution.",
        warehouse_address: "Plot 14, Sion Logistics Park, Mumbai",
        warehouse_lat: 19.0434,
        warehouse_lng: 72.8639,
        verification_status: "approved",
        verified_by: 1,
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        user_id: 5,
        organization_name: "Arogya MedAid Trust",
        registration_number: "NGO-MH-2019-882",
        description: "Emergency trauma kits, insulin, ORS, and essential medicines.",
        warehouse_address: "Sector 4, Goregaon Medical Depot, Mumbai",
        warehouse_lat: 19.1663,
        warehouse_lng: 72.8526,
        verification_status: "approved",
        verified_by: 1,
        created_at: now,
        updated_at: now,
      },
    ],
    disaster_zones: [
      {
        id: 1,
        name: "Mithi River Flood Belt",
        disaster_type: "flood",
        severity: "critical",
        center_lat: 19.079,
        center_lng: 72.878,
        radius_km: 6.5,
        description: "Severe urban flooding affecting low-lying settlements and transit corridors.",
        status: "active",
        created_by: 1,
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        name: "Versova Coastal Cyclone Zone",
        disaster_type: "cyclone",
        severity: "high",
        center_lat: 19.131,
        center_lng: 72.813,
        radius_km: 5.0,
        description: "High wind gusts and storm surge warnings along coastal wards.",
        status: "active",
        created_by: 1,
        created_at: now,
        updated_at: now,
      },
    ],
    ngo_inventory: [
      {
        id: 1,
        ngo_id: 1,
        category: "water",
        item_name: "Purified Drinking Water (20L Cans)",
        description: null,
        quantity_available: 240,
        quantity_reserved: 0,
        unit: "cans",
        expiry_date: todayStr(120),
        status: "available",
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        ngo_id: 1,
        category: "food",
        item_name: "Ready-to-Eat Meal Kits",
        description: null,
        quantity_available: 500,
        quantity_reserved: 0,
        unit: "packs",
        expiry_date: todayStr(45),
        status: "available",
        created_at: now,
        updated_at: now,
      },
      {
        id: 3,
        ngo_id: 1,
        category: "shelter",
        item_name: "Waterproof Family Tents & Tarpaulins",
        description: null,
        quantity_available: 60,
        quantity_reserved: 0,
        unit: "tents",
        expiry_date: null,
        status: "available",
        created_at: now,
        updated_at: now,
      },
      {
        id: 4,
        ngo_id: 2,
        category: "medicine",
        item_name: "First-Aid, Insulin & ORS Trauma Kits",
        description: null,
        quantity_available: 150,
        quantity_reserved: 0,
        unit: "kits",
        expiry_date: todayStr(25),
        status: "available",
        created_at: now,
        updated_at: now,
      },
      {
        id: 5,
        ngo_id: 1,
        category: "clothes",
        item_name: "Thermal Blankets & Rain Ponchos",
        description: null,
        quantity_available: 300,
        quantity_reserved: 0,
        unit: "sets",
        expiry_date: null,
        status: "available",
        created_at: now,
        updated_at: now,
      },
    ],
    donations: [
      {
        id: 1,
        ngo_id: 1,
        inventory_id: 1,
        title: "Initial Stock: Purified Drinking Water (20L Cans)",
        category: "water",
        quantity_donated: 240,
        unit: "cans",
        notes: "Pre-positioned emergency relief inventory.",
        created_at: now,
      },
      {
        id: 2,
        ngo_id: 1,
        inventory_id: 2,
        title: "Initial Stock: Ready-to-Eat Meal Kits",
        category: "food",
        quantity_donated: 500,
        unit: "packs",
        notes: "Pre-positioned emergency relief inventory.",
        created_at: now,
      },
      {
        id: 3,
        ngo_id: 1,
        inventory_id: 3,
        title: "Initial Stock: Waterproof Family Tents & Tarpaulins",
        category: "shelter",
        quantity_donated: 60,
        unit: "tents",
        notes: "Pre-positioned emergency relief inventory.",
        created_at: now,
      },
      {
        id: 4,
        ngo_id: 2,
        inventory_id: 4,
        title: "Initial Stock: First-Aid, Insulin & ORS Trauma Kits",
        category: "medicine",
        quantity_donated: 150,
        unit: "kits",
        notes: "Pre-positioned emergency relief inventory.",
        created_at: now,
      },
      {
        id: 5,
        ngo_id: 1,
        inventory_id: 5,
        title: "Initial Stock: Thermal Blankets & Rain Ponchos",
        category: "clothes",
        quantity_donated: 300,
        unit: "sets",
        notes: "Pre-positioned emergency relief inventory.",
        created_at: now,
      },
    ],
    emergency_requests: [],
    resource_matches: [],
    deliveries: [],
    notifications: [],
  };

  const seeds = [
    {
      id: 1,
      code: "REQ-MUM101",
      zoneId: 1,
      zoneSeverity: "critical",
      title: "Insulin & Trauma Kits for Flooded Clinic",
      description: "Ground floor flooded; diabetic elderly patients need urgent insulin and ORS.",
      category: "medicine",
      item_details: "Insulin vials, ORS packets, bandages",
      qty: 25,
      unit: "kits",
      people: 42,
      children: 6,
      elderly: 14,
      medical: true,
      urgency: "critical",
      lat: 19.0825,
      lng: 72.881,
      address: "Kurla West Community Hall, Mumbai",
      status: "verified",
    },
    {
      id: 2,
      code: "REQ-MUM102",
      zoneId: 1,
      zoneSeverity: "critical",
      title: "Clean Drinking Water for 85 Displaced Residents",
      description: "Municipal supply contaminated due to floodwater.",
      category: "water",
      item_details: "20L Drinking Water Cans",
      qty: 40,
      unit: "cans",
      people: 85,
      children: 22,
      elderly: 12,
      medical: false,
      urgency: "high",
      lat: 19.1045,
      lng: 72.875,
      address: "Saki Naka School Shelter, Mumbai",
      status: "pending",
    },
    {
      id: 3,
      code: "REQ-MUM103",
      zoneId: 2,
      zoneSeverity: "high",
      title: "Emergency Tarpaulins & Tents Near Coast",
      description: "Roofs damaged by cyclone winds; families sheltering outdoors.",
      category: "shelter",
      item_details: "Waterproof family tents",
      qty: 15,
      unit: "tents",
      people: 60,
      children: 18,
      elderly: 9,
      medical: false,
      urgency: "high",
      lat: 19.133,
      lng: 72.817,
      address: "Versova Fishing Village Ward, Mumbai",
      status: "pending",
    },
  ];

  s.emergency_requests = seeds.map((sr) => {
    const scored = calculatePriorityScore({
      category: sr.category,
      people_affected: sr.people,
      children_count: sr.children,
      elderly_count: sr.elderly,
      has_medical_emergency: sr.medical,
      reported_urgency: sr.urgency,
      zone_severity: sr.zoneSeverity,
    });
    return {
      id: sr.id,
      request_code: sr.code,
      citizen_id: 2,
      disaster_zone_id: sr.zoneId,
      title: sr.title,
      description: sr.description,
      category: sr.category,
      item_details: sr.item_details,
      quantity_requested: sr.qty,
      unit: sr.unit,
      people_affected: sr.people,
      children_count: sr.children,
      elderly_count: sr.elderly,
      has_medical_emergency: sr.medical,
      reported_urgency: sr.urgency,
      latitude: sr.lat,
      longitude: sr.lng,
      address: sr.address,
      ai_priority_score: scored.score,
      priority_tier: scored.tier,
      ai_score_breakdown: scored.breakdown,
      status: sr.status,
      verified_by: sr.status === "verified" ? 1 : null,
      rejection_reason: null,
      created_at: now,
      updated_at: now,
    };
  });

  return s;
}

let state = createInitialState();
const listeners = new Set();

export function subscribeEvents(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function emitEvent(eventName, payload) {
  for (const cb of listeners) {
    try {
      cb(eventName, payload);
    } catch {
      // ignore subscriber errors
    }
  }
}

function nextId(collection) {
  state.counters[collection] += 1;
  return state.counters[collection];
}

function syncInventoryStatus(inv) {
  if (inv.quantity_available <= 0) {
    inv.quantity_available = 0;
    inv.status = "depleted";
  } else if (inv.quantity_available <= 10) {
    inv.status = "low_stock";
  } else {
    inv.status = "available";
  }
}

function requireAuth(allowedRoles = []) {
  const user = state.users.find((u) => u.id === state.currentUserId);
  if (!user) throw apiError("Unauthorized. Please sign in.", 401);
  if (!user.is_active) {
    throw apiError("Your account has been suspended. Contact an administrator.", 403);
  }
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    throw apiError(`Access restricted to roles: ${allowedRoles.join(", ")}.`, 403);
  }
  return user;
}

function serializeUser(u, includeProfile = true) {
  const out = {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    is_active: u.is_active,
    is_verified: u.is_verified,
    latitude: u.latitude != null ? Number(u.latitude) : null,
    longitude: u.longitude != null ? Number(u.longitude) : null,
    address: u.address,
    created_at: u.created_at,
    updated_at: u.updated_at,
  };
  if (includeProfile) {
    if (u.role === "ngo") {
      const np = state.ngo_profiles.find((n) => n.user_id === u.id);
      if (np) out.ngo_profile = { ...np };
    } else if (u.role === "volunteer") {
      const vp = state.volunteer_profiles.find((v) => v.user_id === u.id);
      if (vp) out.volunteer_profile = { ...vp };
    }
  }
  return out;
}

function serializeInventory(inv) {
  const ngo = state.ngo_profiles.find((n) => n.id === inv.ngo_id);
  return { ...inv, ngo_name: ngo ? ngo.organization_name : null };
}

function serializeDonation(d) {
  const ngo = state.ngo_profiles.find((n) => n.id === d.ngo_id);
  return { ...d, ngo_name: ngo ? ngo.organization_name : null };
}

function serializeMatch(m) {
  const ngo = state.ngo_profiles.find((n) => n.id === m.ngo_id);
  const inv = state.ngo_inventory.find((i) => i.id === m.inventory_id);
  return {
    ...m,
    ngo_name: ngo ? ngo.organization_name : null,
    warehouse_address: ngo ? ngo.warehouse_address : null,
    warehouse_lat: ngo ? Number(ngo.warehouse_lat) : null,
    warehouse_lng: ngo ? Number(ngo.warehouse_lng) : null,
    item_name: inv ? inv.item_name : null,
    unit: inv ? inv.unit : null,
    match_score: Math.round(Number(m.match_score) * 100) / 100,
    distance_km: Math.round(Number(m.distance_km) * 100) / 100,
  };
}

function serializeDelivery(d) {
  const req = state.emergency_requests.find((r) => r.id === d.request_id);
  const vol = state.users.find((u) => u.id === d.volunteer_id);
  return {
    ...d,
    request_code: req ? req.request_code : null,
    request_title: req ? req.title : null,
    category: req ? req.category : null,
    dropoff_address: req ? req.address : null,
    volunteer_name: vol ? vol.full_name : null,
    volunteer_phone: vol ? vol.phone : null,
  };
}

function serializeRequest(req, includeRelations = true) {
  const out = { ...req, ai_priority_score: Math.round(Number(req.ai_priority_score) * 100) / 100 };
  if (includeRelations) {
    const citizen = state.users.find((u) => u.id === req.citizen_id);
    const zone = req.disaster_zone_id
      ? state.disaster_zones.find((z) => z.id === req.disaster_zone_id)
      : null;
    out.citizen_name = citizen ? citizen.full_name : null;
    out.citizen_phone = citizen ? citizen.phone : null;
    out.zone_name = zone ? zone.name : null;
    out.matches = state.resource_matches
      .filter((m) => m.request_id === req.id)
      .map(serializeMatch);
    out.deliveries = state.deliveries
      .filter((d) => d.request_id === req.id)
      .map(serializeDelivery);
  }
  return out;
}

function findMatchingZone(lat, lng) {
  const active = state.disaster_zones.filter((z) => z.status === "active");
  const matches = [];
  for (const z of active) {
    const dist = haversineKm(lat, lng, z.center_lat, z.center_lng);
    if (dist <= Number(z.radius_km)) {
      matches.push({ rank: SEVERITY_RANK[z.severity] || 0, negDist: -dist, zone: z });
    }
  }
  if (matches.length === 0) return null;
  matches.sort((a, b) => b.rank - a.rank || b.negDist - a.negDist);
  return matches[0].zone;
}

function computeMatchCandidates(req, limit = 5) {
  const today = todayStr(0);
  const qtyNeeded = Math.max(1, Number(req.quantity_requested));
  const candidates = [];

  for (const item of state.ngo_inventory) {
    if (item.category !== req.category || item.quantity_available <= 0) continue;
    const ngo = state.ngo_profiles.find((n) => n.id === item.ngo_id);
    if (!ngo || ngo.verification_status !== "approved") continue;
    const ngoUser = state.users.find((u) => u.id === ngo.user_id);
    if (!ngoUser || !ngoUser.is_active) continue;
    if (item.expiry_date && item.expiry_date < today) continue;

    const distanceKm = haversineKm(req.latitude, req.longitude, ngo.warehouse_lat, ngo.warehouse_lng);
    const proximityScore = 100.0 * Math.exp(-distanceKm / 25.0);
    const sufficiencyScore = Math.min(1.0, item.quantity_available / qtyNeeded) * 100.0;

    let freshnessScore = 80.0;
    if (item.expiry_date) {
      const daysLeft = Math.round(
        (new Date(item.expiry_date).getTime() - new Date(today).getTime()) / 86400000
      );
      if (daysLeft <= 30) freshnessScore = 100.0;
      else if (daysLeft <= 180) freshnessScore = 85.0;
      else freshnessScore = 70.0;
    }

    const composite =
      Math.round((0.45 * proximityScore + 0.35 * sufficiencyScore + 0.2 * freshnessScore) * 100) /
      100;
    const matchedQty = Math.min(qtyNeeded, item.quantity_available);

    candidates.push({
      inventory_id: item.id,
      ngo_id: ngo.id,
      ngo_name: ngo.organization_name,
      warehouse_address: ngo.warehouse_address,
      warehouse_lat: Number(ngo.warehouse_lat),
      warehouse_lng: Number(ngo.warehouse_lng),
      item_name: item.item_name,
      unit: item.unit,
      quantity_available: item.quantity_available,
      matched_quantity: matchedQty,
      distance_km: distanceKm,
      match_score: composite,
      coverage_percent: Math.round((matchedQty / qtyNeeded) * 1000) / 10,
    });
  }

  candidates.sort((a, b) => b.match_score - a.match_score || a.distance_km - b.distance_km);
  return candidates.slice(0, limit);
}

function addNotification({
  user_id,
  title,
  message,
  type = "system",
  related_entity_type = null,
  related_entity_id = null,
}) {
  const notif = {
    id: nextId("notifications"),
    user_id,
    title,
    message,
    type,
    related_entity_type,
    related_entity_id,
    is_read: false,
    created_at: nowIso(),
  };
  state.notifications.push(notif);
  if (state.currentUserId === user_id) {
    emitEvent("notification", notif);
  }
  return notif;
}

function notifyRole({ role, title, message, type = "system", related_entity_type = null, related_entity_id = null }) {
  for (const u of state.users) {
    if (u.role === role && u.is_active) {
      addNotification({
        user_id: u.id,
        title,
        message,
        type,
        related_entity_type,
        related_entity_id,
      });
    }
  }
}

function validateCoords(lat, lng) {
  const la = Number(lat);
  const ln = Number(lng);
  if (Number.isNaN(la) || Number.isNaN(ln) || la < -90 || la > 90 || ln < -180 || ln > 180) {
    throw apiError("Latitude (-90..90) and longitude (-180..180) must be valid numbers.", 400);
  }
  return [la, ln];
}

function validatePosInt(val, name, min = 1, max = 1000000) {
  const n = Number(val);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw apiError(`${name} must be an integer between ${min} and ${max}.`, 400);
  }
  return n;
}

function recalculateOpenPriorities() {
  let updated = 0;
  for (const req of state.emergency_requests) {
    if (!["pending", "verified", "matched"].includes(req.status)) continue;
    const zone = req.disaster_zone_id
      ? state.disaster_zones.find((z) => z.id === req.disaster_zone_id)
      : null;
    const zoneSev = zone && zone.status === "active" ? zone.severity : null;
    const scored = calculatePriorityScore({
      category: req.category,
      people_affected: req.people_affected,
      children_count: req.children_count,
      elderly_count: req.elderly_count,
      has_medical_emergency: req.has_medical_emergency,
      reported_urgency: req.reported_urgency,
      zone_severity: zoneSev,
      created_at: req.created_at,
    });
    if (Math.abs(scored.score - req.ai_priority_score) >= 0.1 || scored.tier !== req.priority_tier) {
      req.ai_priority_score = scored.score;
      req.priority_tier = scored.tier;
      req.ai_score_breakdown = scored.breakdown;
      updated += 1;
    }
  }
  return updated;
}

function recalculateRequestsForZone(zone) {
  for (const req of state.emergency_requests) {
    if (!["pending", "verified", "matched"].includes(req.status)) continue;
    const dist = haversineKm(req.latitude, req.longitude, zone.center_lat, zone.center_lng);
    const inside = zone.status === "active" && dist <= Number(zone.radius_km);
    let zoneSev = null;
    if (inside) {
      const best = findMatchingZone(req.latitude, req.longitude);
      req.disaster_zone_id = best ? best.id : zone.id;
      zoneSev = best ? best.severity : zone.severity;
    } else if (req.disaster_zone_id === zone.id) {
      const best = findMatchingZone(req.latitude, req.longitude);
      req.disaster_zone_id = best ? best.id : null;
      zoneSev = best ? best.severity : null;
    } else {
      continue;
    }
    const scored = calculatePriorityScore({
      category: req.category,
      people_affected: req.people_affected,
      children_count: req.children_count,
      elderly_count: req.elderly_count,
      has_medical_emergency: req.has_medical_emergency,
      reported_urgency: req.reported_urgency,
      zone_severity: zoneSev,
      created_at: req.created_at,
    });
    req.ai_priority_score = scored.score;
    req.priority_tier = scored.tier;
    req.ai_score_breakdown = scored.breakdown;
    req.updated_at = nowIso();
  }
}

export const inMemoryEngine = {
  // ---------------- AUTH ----------------
  async login({ email, password }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const user = state.users.find((u) => u.email === cleanEmail);
    if (!user || user.password !== String(password || "")) {
      throw apiError("Invalid email or password.", 401);
    }
    if (!user.is_active) {
      throw apiError("Your account has been suspended. Contact an administrator.", 403);
    }
    state.currentUserId = user.id;
    return {
      message: "Login successful.",
      access_token: `inmem-token-${user.id}`,
      user: serializeUser(user),
    };
  },

  async register(data) {
    const role = String(data.role || "").trim().toLowerCase();
    if (!["citizen", "volunteer", "ngo"].includes(role)) {
      throw apiError("Invalid role. Allowed: citizen, volunteer, ngo.", 400);
    }
    const email = String(data.email || "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw apiError("Invalid email address format.", 400);
    }
    if (!data.password || String(data.password).length < 6) {
      throw apiError("Password must be at least 6 characters long.", 400);
    }
    if (!data.full_name || !String(data.full_name).trim()) {
      throw apiError("Full name is required.", 400);
    }
    if (!data.phone || !/^[0-9+\-\s()]{7,20}$/.test(String(data.phone).trim())) {
      throw apiError("Invalid phone number format.", 400);
    }
    if (state.users.some((u) => u.email === email)) {
      throw apiError("Email is already registered.", 409);
    }

    let lat = null;
    let lng = null;
    if (data.latitude != null && data.longitude != null && data.latitude !== "" && data.longitude !== "") {
      [lat, lng] = validateCoords(data.latitude, data.longitude);
    }

    let wLat = null;
    let wLng = null;
    if (role === "ngo") {
      if (!data.organization_name || !data.registration_number || !data.warehouse_address) {
        throw apiError("Organization name, registration number, and warehouse address are required.", 400);
      }
      if (state.ngo_profiles.some((n) => n.registration_number === String(data.registration_number).trim())) {
        throw apiError("NGO registration number already exists.", 409);
      }
      [wLat, wLng] = validateCoords(data.warehouse_lat, data.warehouse_lng);
      if (lat == null) {
        lat = wLat;
        lng = wLng;
      }
    }

    const now = nowIso();
    const user = {
      id: nextId("users"),
      full_name: String(data.full_name).trim(),
      email,
      password: String(data.password),
      phone: String(data.phone).trim(),
      role,
      is_active: true,
      is_verified: role === "citizen",
      latitude: lat,
      longitude: lng,
      address: String(data.address || "").trim() || null,
      created_at: now,
      updated_at: now,
    };
    state.users.push(user);

    if (role === "ngo") {
      state.ngo_profiles.push({
        id: nextId("ngo_profiles"),
        user_id: user.id,
        organization_name: String(data.organization_name).trim(),
        registration_number: String(data.registration_number).trim(),
        description: String(data.description || "").trim() || null,
        warehouse_address: String(data.warehouse_address).trim(),
        warehouse_lat: wLat,
        warehouse_lng: wLng,
        verification_status: "pending",
        verified_by: null,
        created_at: now,
        updated_at: now,
      });
    } else if (role === "volunteer") {
      state.volunteer_profiles.push({
        id: nextId("volunteer_profiles"),
        user_id: user.id,
        availability_status: "available",
        vehicle_type: String(data.vehicle_type || "Two-Wheeler / Car").trim(),
        max_capacity_kg: validatePosInt(data.max_capacity_kg ?? 25, "max_capacity_kg", 1, 10000),
        service_radius_km: validatePosInt(data.service_radius_km ?? 20, "service_radius_km", 1, 500),
        completed_deliveries: 0,
        created_at: now,
        updated_at: now,
      });
    }

    state.currentUserId = user.id;
    return {
      message: "Registration successful.",
      access_token: `inmem-token-${user.id}`,
      user: serializeUser(user),
    };
  },

  logout() {
    state.currentUserId = null;
  },

  async me() {
    const user = requireAuth();
    return { user: serializeUser(user) };
  },

  async updateProfile(data) {
    const user = requireAuth();
    const now = nowIso();
    if (data.full_name && String(data.full_name).trim()) {
      user.full_name = String(data.full_name).trim();
    }
    if (data.phone && String(data.phone).trim()) {
      user.phone = String(data.phone).trim();
    }
    if ("address" in data) {
      user.address = String(data.address || "").trim() || null;
    }
    if (data.latitude != null && data.longitude != null && data.latitude !== "" && data.longitude !== "") {
      const [la, ln] = validateCoords(data.latitude, data.longitude);
      user.latitude = la;
      user.longitude = ln;
    }
    user.updated_at = now;

    if (user.role === "volunteer") {
      const vp = state.volunteer_profiles.find((v) => v.user_id === user.id);
      if (vp) {
        if ("vehicle_type" in data) vp.vehicle_type = String(data.vehicle_type || "").trim();
        if ("max_capacity_kg" in data) {
          vp.max_capacity_kg = validatePosInt(data.max_capacity_kg, "max_capacity_kg", 1, 10000);
        }
        if ("service_radius_km" in data) {
          vp.service_radius_km = validatePosInt(data.service_radius_km, "service_radius_km", 1, 500);
        }
        if ("availability_status" in data && ["available", "busy", "offline"].includes(data.availability_status)) {
          vp.availability_status = data.availability_status;
        }
        vp.updated_at = now;
      }
    }

    if (user.role === "ngo") {
      const np = state.ngo_profiles.find((n) => n.user_id === user.id);
      if (np) {
        if ("description" in data) np.description = String(data.description || "").trim() || null;
        if (data.warehouse_address && String(data.warehouse_address).trim()) {
          np.warehouse_address = String(data.warehouse_address).trim();
        }
        if (data.warehouse_lat != null && data.warehouse_lng != null) {
          const [wl, wn] = validateCoords(data.warehouse_lat, data.warehouse_lng);
          np.warehouse_lat = wl;
          np.warehouse_lng = wn;
        }
        np.updated_at = now;
      }
    }

    return { message: "Profile updated.", user: serializeUser(user) };
  },

  // ---------------- REQUESTS ----------------
  async listRequests(params = {}) {
    const user = requireAuth();
    recalculateOpenPriorities();
    let list = [...state.emergency_requests];
    if (user.role === "citizen") {
      list = list.filter((r) => r.citizen_id === user.id);
    } else if (user.role === "ngo" || user.role === "volunteer") {
      list = list.filter((r) =>
        ["verified", "matched", "assigned", "in_transit", "delivered"].includes(r.status)
      );
    }
    if (params.status) list = list.filter((r) => r.status === params.status);
    if (params.category) list = list.filter((r) => r.category === params.category);
    if (params.priority_tier) list = list.filter((r) => r.priority_tier === params.priority_tier);

    list.sort((a, b) => b.ai_priority_score - a.ai_priority_score);
    return { requests: list.map((r) => serializeRequest(r)) };
  },

  async getRequestById(id) {
    const user = requireAuth();
    const req = state.emergency_requests.find((r) => r.id === Number(id));
    if (!req) throw apiError("Emergency request not found.", 404);
    if (user.role === "citizen" && req.citizen_id !== user.id) {
      throw apiError("Access denied.", 403);
    }
    return { request: serializeRequest(req) };
  },

  async createRequest(data) {
    const user = requireAuth(["citizen"]);
    if (!data.title || !data.item_details || !data.address) {
      throw apiError("Title, item details, and address are required.", 400);
    }
    const category = String(data.category || "").toLowerCase();
    if (!RESOURCE_CATEGORIES.has(category)) throw apiError("Invalid category.", 400);
    const urgency = String(data.reported_urgency || "medium").toLowerCase();
    if (!URGENCY_LEVELS.has(urgency)) throw apiError("Invalid urgency level.", 400);

    const qty = validatePosInt(data.quantity_requested, "quantity_requested", 1, 100000);
    const people = validatePosInt(data.people_affected ?? 1, "people_affected", 1, 100000);
    const children = validatePosInt(data.children_count ?? 0, "children_count", 0, people);
    const elderly = validatePosInt(data.elderly_count ?? 0, "elderly_count", 0, people);
    if (children + elderly > people) {
      throw apiError("children_count + elderly_count cannot exceed people_affected.", 400);
    }
    const [lat, lng] = validateCoords(data.latitude, data.longitude);
    const hasMedical = Boolean(data.has_medical_emergency);
    const zone = findMatchingZone(lat, lng);
    const scored = calculatePriorityScore({
      category,
      people_affected: people,
      children_count: children,
      elderly_count: elderly,
      has_medical_emergency: hasMedical,
      reported_urgency: urgency,
      zone_severity: zone ? zone.severity : null,
    });

    const now = nowIso();
    const code = `REQ-${Math.random().toString(16).slice(2, 10).toUpperCase()}`;
    const req = {
      id: nextId("emergency_requests"),
      request_code: code,
      citizen_id: user.id,
      disaster_zone_id: zone ? zone.id : null,
      title: String(data.title).trim(),
      description: String(data.description || "").trim() || null,
      category,
      item_details: String(data.item_details).trim(),
      quantity_requested: qty,
      unit: String(data.unit || "units").trim() || "units",
      people_affected: people,
      children_count: children,
      elderly_count: elderly,
      has_medical_emergency: hasMedical,
      reported_urgency: urgency,
      latitude: lat,
      longitude: lng,
      address: String(data.address).trim(),
      ai_priority_score: scored.score,
      priority_tier: scored.tier,
      ai_score_breakdown: scored.breakdown,
      status: "pending",
      verified_by: null,
      rejection_reason: null,
      created_at: now,
      updated_at: now,
    };
    state.emergency_requests.push(req);

    notifyRole({
      role: "admin",
      title: `New ${scored.tier.toUpperCase()} Request (${code})`,
      message: `${user.full_name} requested ${qty} ${req.unit} of ${req.item_details}. AI Priority: ${scored.score}/100.`,
      type: "system",
      related_entity_type: "emergency_request",
      related_entity_id: req.id,
    });

    const payload = serializeRequest(req);
    emitEvent("request_created", payload);
    return { message: "Emergency request submitted.", request: payload };
  },

  async updateRequest(id, data) {
    const user = requireAuth(["citizen"]);
    const req = state.emergency_requests.find((r) => r.id === Number(id));
    if (!req) throw apiError("Emergency request not found.", 404);
    if (req.citizen_id !== user.id) throw apiError("You can only edit your own requests.", 403);
    if (req.status !== "pending") {
      throw apiError(
        "Only pending requests can be edited. Verified, assigned, or completed requests are locked.",
        400
      );
    }
    if (!data.title || !data.item_details || !data.address) {
      throw apiError("Title, item details, and address are required.", 400);
    }
    const category = String(data.category || req.category).toLowerCase();
    if (!RESOURCE_CATEGORIES.has(category)) throw apiError("Invalid category.", 400);
    const urgency = String(data.reported_urgency || req.reported_urgency).toLowerCase();
    if (!URGENCY_LEVELS.has(urgency)) throw apiError("Invalid urgency level.", 400);

    const qty = validatePosInt(data.quantity_requested, "quantity_requested", 1, 100000);
    const people = validatePosInt(data.people_affected ?? req.people_affected, "people_affected", 1, 100000);
    const children = validatePosInt(data.children_count ?? 0, "children_count", 0, people);
    const elderly = validatePosInt(data.elderly_count ?? 0, "elderly_count", 0, people);
    if (children + elderly > people) {
      throw apiError("children_count + elderly_count cannot exceed people_affected.", 400);
    }
    const [lat, lng] = validateCoords(data.latitude, data.longitude);
    const hasMedical = Boolean(data.has_medical_emergency);
    const zone = findMatchingZone(lat, lng);
    const scored = calculatePriorityScore({
      category,
      people_affected: people,
      children_count: children,
      elderly_count: elderly,
      has_medical_emergency: hasMedical,
      reported_urgency: urgency,
      zone_severity: zone ? zone.severity : null,
      created_at: req.created_at,
    });

    Object.assign(req, {
      disaster_zone_id: zone ? zone.id : null,
      title: String(data.title).trim(),
      description: String(data.description || "").trim() || null,
      category,
      item_details: String(data.item_details).trim(),
      quantity_requested: qty,
      unit: String(data.unit || req.unit).trim() || "units",
      people_affected: people,
      children_count: children,
      elderly_count: elderly,
      has_medical_emergency: hasMedical,
      reported_urgency: urgency,
      latitude: lat,
      longitude: lng,
      address: String(data.address).trim(),
      ai_priority_score: scored.score,
      priority_tier: scored.tier,
      ai_score_breakdown: scored.breakdown,
      updated_at: nowIso(),
    });

    const payload = serializeRequest(req);
    emitEvent("request_updated", payload);
    return { message: "Emergency request updated.", request: payload };
  },

  async cancelRequest(id) {
    const user = requireAuth(["citizen"]);
    const req = state.emergency_requests.find((r) => r.id === Number(id));
    if (!req) throw apiError("Emergency request not found.", 404);
    if (req.citizen_id !== user.id) throw apiError("You can only cancel your own requests.", 403);
    if (req.status !== "pending") throw apiError("Only pending requests can be cancelled.", 400);

    req.status = "cancelled";
    req.updated_at = nowIso();
    const payload = serializeRequest(req);
    emitEvent("request_updated", payload);
    return { message: "Request cancelled.", request: payload };
  },

  // ---------------- NGO ----------------
  async getNgoInventory() {
    const user = requireAuth(["ngo"]);
    const ngo = state.ngo_profiles.find((n) => n.user_id === user.id);
    if (!ngo) throw apiError("NGO profile not found.", 404);
    const items = state.ngo_inventory
      .filter((i) => i.ngo_id === ngo.id)
      .sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || ""))
      .map(serializeInventory);
    return { inventory: items, ngo: { ...ngo } };
  },

  async addNgoInventory(data) {
    const user = requireAuth(["ngo"]);
    const ngo = state.ngo_profiles.find((n) => n.user_id === user.id);
    const category = String(data.category || "").toLowerCase();
    if (!RESOURCE_CATEGORIES.has(category)) throw apiError("Invalid category.", 400);
    if (!data.item_name || !String(data.item_name).trim()) throw apiError("Item name is required.", 400);
    const qty = validatePosInt(data.quantity_available, "quantity_available", 0, 1000000);
    const now = nowIso();
    const item = {
      id: nextId("ngo_inventory"),
      ngo_id: ngo.id,
      category,
      item_name: String(data.item_name).trim(),
      description: String(data.description || "").trim() || null,
      quantity_available: qty,
      quantity_reserved: 0,
      unit: String(data.unit || "units").trim() || "units",
      expiry_date: data.expiry_date || null,
      status: "available",
      created_at: now,
      updated_at: now,
    };
    syncInventoryStatus(item);
    state.ngo_inventory.push(item);
    return { message: "Inventory item added.", item: serializeInventory(item) };
  },

  async updateNgoInventory(id, data) {
    const user = requireAuth(["ngo"]);
    const ngo = state.ngo_profiles.find((n) => n.user_id === user.id);
    const item = state.ngo_inventory.find((i) => i.id === Number(id) && i.ngo_id === ngo.id);
    if (!item) throw apiError("Inventory item not found.", 404);
    if ("category" in data) item.category = String(data.category).toLowerCase();
    if (data.item_name && String(data.item_name).trim()) item.item_name = String(data.item_name).trim();
    if ("description" in data) item.description = String(data.description || "").trim() || null;
    if ("quantity_available" in data) {
      item.quantity_available = validatePosInt(data.quantity_available, "quantity_available", 0, 1000000);
    }
    if (data.unit && String(data.unit).trim()) item.unit = String(data.unit).trim();
    if ("expiry_date" in data) item.expiry_date = data.expiry_date || null;
    syncInventoryStatus(item);
    item.updated_at = nowIso();
    return { message: "Inventory updated.", item: serializeInventory(item) };
  },

  async deleteNgoInventory(id) {
    const user = requireAuth(["ngo"]);
    const ngo = state.ngo_profiles.find((n) => n.user_id === user.id);
    const idx = state.ngo_inventory.findIndex((i) => i.id === Number(id) && i.ngo_id === ngo.id);
    if (idx === -1) throw apiError("Inventory item not found.", 404);
    const linked = state.resource_matches.some(
      (m) => m.inventory_id === Number(id) && ["proposed", "confirmed"].includes(m.status)
    );
    if (linked) throw apiError("Cannot delete inventory item linked to active resource matches.", 409);
    state.ngo_inventory.splice(idx, 1);
    return { message: "Inventory item removed." };
  },

  async getNgoDonations() {
    const user = requireAuth(["ngo"]);
    const ngo = state.ngo_profiles.find((n) => n.user_id === user.id);
    const donations = state.donations
      .filter((d) => d.ngo_id === ngo.id)
      .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""))
      .map(serializeDonation);
    return { donations };
  },

  async createNgoDonation(data) {
    const user = requireAuth(["ngo"]);
    const ngo = state.ngo_profiles.find((n) => n.user_id === user.id);
    const category = String(data.category || "").toLowerCase();
    if (!RESOURCE_CATEGORIES.has(category)) throw apiError("Invalid category.", 400);
    if (!data.title || !String(data.title).trim()) throw apiError("Donation title is required.", 400);
    const qty = validatePosInt(data.quantity_donated, "quantity_donated", 1, 1000000);
    const unit = String(data.unit || "units").trim() || "units";
    const now = nowIso();

    let invItem;
    if (data.inventory_id) {
      invItem = state.ngo_inventory.find(
        (i) => i.id === Number(data.inventory_id) && i.ngo_id === ngo.id
      );
      if (!invItem) throw apiError("Referenced inventory item not found.", 404);
      invItem.quantity_available += qty;
      if (data.expiry_date) invItem.expiry_date = data.expiry_date;
      syncInventoryStatus(invItem);
      invItem.updated_at = now;
    } else {
      invItem = {
        id: nextId("ngo_inventory"),
        ngo_id: ngo.id,
        category,
        item_name: String(data.item_name || data.title).trim(),
        description: String(data.notes || "").trim() || null,
        quantity_available: qty,
        quantity_reserved: 0,
        unit,
        expiry_date: data.expiry_date || null,
        status: "available",
        created_at: now,
        updated_at: now,
      };
      syncInventoryStatus(invItem);
      state.ngo_inventory.push(invItem);
    }

    const donation = {
      id: nextId("donations"),
      ngo_id: ngo.id,
      inventory_id: invItem.id,
      title: String(data.title).trim(),
      category,
      quantity_donated: qty,
      unit,
      notes: String(data.notes || "").trim() || null,
      created_at: now,
    };
    state.donations.push(donation);
    return {
      message: "Donation logged and inventory stocked.",
      donation: serializeDonation(donation),
      inventory_item: serializeInventory(invItem),
    };
  },

  async getNgoMatches() {
    const user = requireAuth(["ngo"]);
    const ngo = state.ngo_profiles.find((n) => n.user_id === user.id);
    const list = state.resource_matches
      .filter((m) => m.ngo_id === ngo.id)
      .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""))
      .map((m) => {
        const d = serializeMatch(m);
        const req = state.emergency_requests.find((r) => r.id === m.request_id);
        if (req) {
          const citizen = state.users.find((u) => u.id === req.citizen_id);
          d.request = {
            ...serializeRequest(req, false),
            citizen_name: citizen ? citizen.full_name : null,
            citizen_phone: citizen ? citizen.phone : null,
          };
          const linked = state.deliveries.filter(
            (deliv) => deliv.match_id === m.id || deliv.request_id === req.id
          );
          d.deliveries = linked.map(serializeDelivery);
        } else {
          d.deliveries = [];
        }
        return d;
      });
    return { matches: list, ngo_verification_status: ngo.verification_status };
  },

  async confirmNgoMatch(matchId) {
    const user = requireAuth(["ngo"]);
    const ngo = state.ngo_profiles.find((n) => n.user_id === user.id);
    if (ngo.verification_status !== "approved") {
      throw apiError(
        `Distribution actions are restricted while your NGO status is '${ngo.verification_status}'.`,
        403
      );
    }
    const match = state.resource_matches.find(
      (m) => m.id === Number(matchId) && m.ngo_id === ngo.id
    );
    if (!match) throw apiError("Resource match not found.", 404);
    if (match.status !== "proposed") {
      throw apiError(`Only proposed matches can be confirmed (current: ${match.status}).`, 400);
    }
    const inv = state.ngo_inventory.find((i) => i.id === match.inventory_id);
    if (!inv || inv.quantity_available < match.matched_quantity) {
      throw apiError("Insufficient stock available to reserve.", 400);
    }

    const now = nowIso();
    inv.quantity_available -= match.matched_quantity;
    inv.quantity_reserved += match.matched_quantity;
    syncInventoryStatus(inv);
    inv.updated_at = now;
    match.status = "confirmed";
    match.updated_at = now;

    const req = state.emergency_requests.find((r) => r.id === match.request_id);
    if (req && req.status === "verified") {
      req.status = "matched";
      req.updated_at = now;
    }
    if (req) {
      addNotification({
        user_id: req.citizen_id,
        title: `Resources Matched (${req.request_code})`,
        message: `${ngo.organization_name} confirmed ${match.matched_quantity} ${inv.unit} of ${inv.item_name}.`,
        type: "match_found",
        related_entity_type: "emergency_request",
        related_entity_id: req.id,
      });
      notifyRole({
        role: "volunteer",
        title: `Pickup Ready: ${req.request_code}`,
        message: `${ngo.organization_name} has ${match.matched_quantity} ${inv.unit} ready for ${req.address}.`,
        type: "match_found",
        related_entity_type: "emergency_request",
        related_entity_id: req.id,
      });
      emitEvent("request_updated", serializeRequest(req));
    }

    return { message: "Match confirmed and stock reserved.", match: serializeMatch(match) };
  },

  async cancelNgoMatch(matchId) {
    const user = requireAuth(["ngo"]);
    const ngo = state.ngo_profiles.find((n) => n.user_id === user.id);
    if (ngo.verification_status !== "approved") {
      throw apiError("Only approved NGOs can manage resource distribution matches.", 403);
    }
    const match = state.resource_matches.find(
      (m) => m.id === Number(matchId) && m.ngo_id === ngo.id
    );
    if (!match) throw apiError("Resource match not found.", 404);
    if (!["proposed", "confirmed"].includes(match.status)) {
      throw apiError("Match cannot be cancelled.", 400);
    }
    if (match.status === "confirmed") {
      const inv = state.ngo_inventory.find((i) => i.id === match.inventory_id);
      if (inv) {
        const restore = Math.min(match.matched_quantity, inv.quantity_reserved);
        inv.quantity_reserved -= restore;
        inv.quantity_available += restore;
        syncInventoryStatus(inv);
        inv.updated_at = nowIso();
      }
    }
    match.status = "cancelled";
    match.updated_at = nowIso();
    return { message: "Match cancelled.", match: serializeMatch(match) };
  },

  // ---------------- VOLUNTEER ----------------
  async getNearbyRequests(params = {}) {
    const user = requireAuth(["volunteer"]);
    const vp = state.volunteer_profiles.find((v) => v.user_id === user.id);
    const latParam = params.lat ?? user.latitude;
    const lngParam = params.lng ?? user.longitude;
    const maxRadius = Number(params.radius_km ?? (vp ? vp.service_radius_km : 50));
    const hasOrigin = latParam != null && lngParam != null && latParam !== "" && lngParam !== "";

    let originLat = null;
    let originLng = null;
    if (hasOrigin) {
      [originLat, originLng] = validateCoords(latParam, lngParam);
    }

    const candidates = state.emergency_requests.filter(
      (r) =>
        ["verified", "matched"].includes(r.status) &&
        (!params.category || r.category === params.category)
    );

    const results = [];
    for (const req of candidates) {
      const claimed = state.deliveries.some(
        (d) =>
          d.request_id === req.id &&
          ["assigned", "picked_up", "in_transit", "delivered"].includes(d.status)
      );
      if (claimed) continue;

      const item = serializeRequest(req);
      if (hasOrigin) {
        const dist = haversineKm(originLat, originLng, req.latitude, req.longitude);
        item.distance_km = dist;
        if (dist > maxRadius && params.ignore_radius !== "true") continue;
      } else {
        item.distance_km = null;
      }
      results.push(item);
    }

    results.sort(
      (a, b) =>
        b.ai_priority_score - a.ai_priority_score ||
        (a.distance_km ?? 9999) - (b.distance_km ?? 9999)
    );
    return { requests: results };
  },

  async acceptDelivery(data) {
    const user = requireAuth(["volunteer"]);
    const req = state.emergency_requests.find((r) => r.id === Number(data.request_id));
    if (!req) throw apiError("Emergency request not found.", 404);
    if (!["verified", "matched"].includes(req.status)) {
      throw apiError("Only verified or matched requests can be accepted.", 400);
    }
    const existing = state.deliveries.some(
      (d) =>
        d.request_id === req.id &&
        ["assigned", "picked_up", "in_transit", "delivered"].includes(d.status)
    );
    if (existing) throw apiError("This request has already been claimed by a volunteer.", 409);

    const confirmedMatch = state.resource_matches.find(
      (m) => m.request_id === req.id && m.status === "confirmed"
    );
    const ngo = confirmedMatch
      ? state.ngo_profiles.find((n) => n.id === confirmedMatch.ngo_id)
      : null;

    const now = nowIso();
    const delivery = {
      id: nextId("deliveries"),
      request_id: req.id,
      match_id: confirmedMatch ? confirmedMatch.id : null,
      volunteer_id: user.id,
      status: "assigned",
      pickup_lat: ngo ? ngo.warehouse_lat : null,
      pickup_lng: ngo ? ngo.warehouse_lng : null,
      dropoff_lat: req.latitude,
      dropoff_lng: req.longitude,
      current_lat: user.latitude,
      current_lng: user.longitude,
      delivery_notes: String(data.delivery_notes || "").trim() || null,
      assigned_at: now,
      picked_up_at: null,
      delivered_at: null,
      updated_at: now,
    };
    state.deliveries.push(delivery);
    req.status = "assigned";
    req.updated_at = now;

    const vp = state.volunteer_profiles.find((v) => v.user_id === user.id);
    if (vp) {
      vp.availability_status = "busy";
      vp.updated_at = now;
    }

    addNotification({
      user_id: req.citizen_id,
      title: `Volunteer Assigned (${req.request_code})`,
      message: `${user.full_name} accepted your delivery and is coordinating pickup.`,
      type: "assignment",
      related_entity_type: "delivery",
      related_entity_id: delivery.id,
    });
    if (ngo) {
      addNotification({
        user_id: ngo.user_id,
        title: `Volunteer Assigned for Pickup (${req.request_code})`,
        message: `${user.full_name} (${user.phone}) will pick up ${confirmedMatch.matched_quantity} units.`,
        type: "assignment",
        related_entity_type: "delivery",
        related_entity_id: delivery.id,
      });
    }

    const serialized = serializeDelivery(delivery);
    emitEvent("delivery_updated", serialized);
    return { message: "Assignment accepted.", delivery: serialized };
  },

  async getMyDeliveries() {
    const user = requireAuth(["volunteer"]);
    const list = state.deliveries
      .filter((d) => d.volunteer_id === user.id)
      .sort((a, b) => (b.assigned_at || "").localeCompare(a.assigned_at || ""))
      .map(serializeDelivery);
    return { deliveries: list };
  },

  async updateDeliveryStatus(id, data) {
    const user = requireAuth(["volunteer"]);
    const delivery = state.deliveries.find(
      (d) => d.id === Number(id) && d.volunteer_id === user.id
    );
    if (!delivery) throw apiError("Delivery not found.", 404);
    const newStatus = String(data.status || "").toLowerCase();
    const allowed = VALID_DELIVERY_TRANSITIONS[delivery.status];
    if (!allowed || !allowed.has(newStatus)) {
      throw apiError(`Cannot move delivery from '${delivery.status}' to '${newStatus}'.`, 400);
    }

    const now = nowIso();
    if (data.current_lat != null && data.current_lng != null) {
      const [cl, cn] = validateCoords(data.current_lat, data.current_lng);
      delivery.current_lat = cl;
      delivery.current_lng = cn;
    }
    if ("delivery_notes" in data) {
      delivery.delivery_notes = String(data.delivery_notes || "").trim() || delivery.delivery_notes;
    }
    delivery.status = newStatus;
    delivery.updated_at = now;

    const req = state.emergency_requests.find((r) => r.id === delivery.request_id);
    const match = delivery.match_id
      ? state.resource_matches.find((m) => m.id === delivery.match_id)
      : null;
    const ngo = match ? state.ngo_profiles.find((n) => n.id === match.ngo_id) : null;
    const vp = state.volunteer_profiles.find((v) => v.user_id === user.id);

    if (newStatus === "picked_up") {
      delivery.picked_up_at = now;
    } else if (newStatus === "in_transit") {
      if (!delivery.picked_up_at) delivery.picked_up_at = now;
      if (req) {
        req.status = "in_transit";
        req.updated_at = now;
      }
    } else if (newStatus === "delivered") {
      delivery.delivered_at = now;
      if (req) {
        req.status = "delivered";
        req.updated_at = now;
      }
      if (match && match.status === "confirmed") {
        match.status = "fulfilled";
        match.updated_at = now;
        const inv = state.ngo_inventory.find((i) => i.id === match.inventory_id);
        if (inv) {
          inv.quantity_reserved = Math.max(0, inv.quantity_reserved - match.matched_quantity);
          syncInventoryStatus(inv);
          inv.updated_at = now;
        }
      }
      if (vp) {
        vp.completed_deliveries += 1;
        const hasMore = state.deliveries.some(
          (d) =>
            d.volunteer_id === user.id &&
            d.id !== delivery.id &&
            ["assigned", "picked_up", "in_transit"].includes(d.status)
        );
        if (!hasMore) vp.availability_status = "available";
        vp.updated_at = now;
      }
    } else if (newStatus === "failed") {
      if (req) {
        req.status = delivery.match_id ? "matched" : "verified";
        req.updated_at = now;
      }
      if (vp) {
        vp.availability_status = "available";
        vp.updated_at = now;
      }
    }

    if (req) {
      addNotification({
        user_id: req.citizen_id,
        title: `Delivery ${newStatus.replace("_", " ")} (${req.request_code})`,
        message: `Volunteer ${user.full_name} updated delivery status to ${newStatus.replace("_", " ")}.`,
        type: "status_update",
        related_entity_type: "delivery",
        related_entity_id: delivery.id,
      });
    }
    if (ngo && match) {
      addNotification({
        user_id: ngo.user_id,
        title: `Distribution Update (${req?.request_code || ""})`,
        message: `Delivery for ${match.matched_quantity} units is now ${newStatus.replace("_", " ")}.`,
        type: "status_update",
        related_entity_type: "delivery",
        related_entity_id: delivery.id,
      });
    }

    const serialized = serializeDelivery(delivery);
    emitEvent("delivery_updated", serialized);
    return { message: "Delivery status updated.", delivery: serialized };
  },

  async updateAvailability(availability_status) {
    const user = requireAuth(["volunteer"]);
    if (!["available", "busy", "offline"].includes(availability_status)) {
      throw apiError("Invalid availability status.", 400);
    }
    const vp = state.volunteer_profiles.find((v) => v.user_id === user.id);
    if (vp) {
      vp.availability_status = availability_status;
      vp.updated_at = nowIso();
    }
    return { message: "Availability updated.", availability_status };
  },

  // ---------------- ZONES & MAP ----------------
  async listZones(params = {}) {
    let zones = [...state.disaster_zones];
    if (params.status) zones = zones.filter((z) => z.status === params.status);
    zones.sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    return { zones: zones.map((z) => ({ ...z })) };
  },

  async createZone(data) {
    const user = requireAuth(["admin"]);
    if (!data.name || !String(data.name).trim()) throw apiError("Zone name is required.", 400);
    const disaster_type = String(data.disaster_type || "").toLowerCase();
    const severity = String(data.severity || "high").toLowerCase();
    if (!DISASTER_TYPES.has(disaster_type)) throw apiError("Invalid disaster_type.", 400);
    if (!ZONE_SEVERITIES.has(severity)) throw apiError("Invalid severity.", 400);
    const [cLat, cLng] = validateCoords(data.center_lat, data.center_lng);
    const radiusKm = Number(data.radius_km ?? 5);
    if (Number.isNaN(radiusKm) || radiusKm <= 0 || radiusKm > 500) {
      throw apiError("radius_km must be between 0.1 and 500.", 400);
    }

    const now = nowIso();
    const zone = {
      id: nextId("disaster_zones"),
      name: String(data.name).trim(),
      disaster_type,
      severity,
      center_lat: cLat,
      center_lng: cLng,
      radius_km: radiusKm,
      description: String(data.description || "").trim() || null,
      status: "active",
      created_by: user.id,
      created_at: now,
      updated_at: now,
    };
    state.disaster_zones.push(zone);
    recalculateRequestsForZone(zone);
    notifyRole({
      role: "volunteer",
      title: `Disaster Zone Alert: ${zone.name}`,
      message: `New ${severity.toUpperCase()} ${disaster_type} zone declared (${radiusKm} km radius).`,
      type: "zone_alert",
      related_entity_type: "disaster_zone",
      related_entity_id: zone.id,
    });
    emitEvent("zone_updated", zone);
    return { message: "Disaster zone created.", zone: { ...zone } };
  },

  async updateZone(id, data) {
    requireAuth(["admin"]);
    const zone = state.disaster_zones.find((z) => z.id === Number(id));
    if (!zone) throw apiError("Disaster zone not found.", 404);

    if (data.name && String(data.name).trim()) zone.name = String(data.name).trim();
    if (data.disaster_type) {
      const dt = String(data.disaster_type).toLowerCase();
      if (!DISASTER_TYPES.has(dt)) throw apiError("Invalid disaster_type.", 400);
      zone.disaster_type = dt;
    }
    if (data.severity) {
      const sv = String(data.severity).toLowerCase();
      if (!ZONE_SEVERITIES.has(sv)) throw apiError("Invalid severity.", 400);
      zone.severity = sv;
    }
    if (data.status) {
      const st = String(data.status).toLowerCase();
      if (!ZONE_STATUSES.has(st)) throw apiError("Invalid status.", 400);
      zone.status = st;
    }
    if (data.radius_km != null) {
      const r = Number(data.radius_km);
      if (Number.isNaN(r) || r <= 0 || r > 500) throw apiError("Invalid radius_km.", 400);
      zone.radius_km = r;
    }
    if (data.center_lat != null && data.center_lng != null) {
      const [cl, cn] = validateCoords(data.center_lat, data.center_lng);
      zone.center_lat = cl;
      zone.center_lng = cn;
    }
    if ("description" in data) zone.description = String(data.description || "").trim() || null;
    zone.updated_at = nowIso();

    recalculateRequestsForZone(zone);
    emitEvent("zone_updated", zone);
    return { message: "Disaster zone updated.", zone: { ...zone } };
  },

  async deleteZone(id) {
    requireAuth(["admin"]);
    const idx = state.disaster_zones.findIndex((z) => z.id === Number(id));
    if (idx === -1) throw apiError("Disaster zone not found.", 404);
    state.disaster_zones.splice(idx, 1);
    for (const req of state.emergency_requests) {
      if (req.disaster_zone_id === Number(id)) req.disaster_zone_id = null;
    }
    emitEvent("zone_deleted", { id: Number(id) });
    return { message: "Disaster zone removed." };
  },

  async getHeatmap() {
    const zones = state.disaster_zones.filter((z) => z.status !== "closed").map((z) => ({ ...z }));
    const activeReqs = state.emergency_requests.filter((r) =>
      ["pending", "verified", "matched", "assigned", "in_transit"].includes(r.status)
    );
    const heatmap_points = activeReqs.map((r) => [
      Number(r.latitude),
      Number(r.longitude),
      Math.min(1.0, Math.max(0.2, Number(r.ai_priority_score) / 100.0)),
    ]);
    const requests = activeReqs.map((r) => ({
      id: r.id,
      request_code: r.request_code,
      title: r.title,
      category: r.category,
      priority_tier: r.priority_tier,
      ai_priority_score: Math.round(Number(r.ai_priority_score) * 10) / 10,
      people_affected: r.people_affected,
      status: r.status,
      address: r.address,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
    }));
    const ngos = state.ngo_profiles
      .filter((n) => n.verification_status === "approved")
      .map((n) => ({
        id: n.id,
        organization_name: n.organization_name,
        warehouse_address: n.warehouse_address,
        latitude: Number(n.warehouse_lat),
        longitude: Number(n.warehouse_lng),
      }));
    return { heatmap_points, zones, requests, ngos };
  },

  async getPublicStats() {
    return {
      active_zones: state.disaster_zones.filter((z) => z.status === "active").length,
      requests_resolved: state.emergency_requests.filter((r) => r.status === "delivered").length,
      active_volunteers: state.users.filter((u) => u.role === "volunteer" && u.is_active).length,
      verified_ngos: state.ngo_profiles.filter((n) => n.verification_status === "approved").length,
    };
  },

  // ---------------- ADMIN ----------------
  async listUsers(params = {}) {
    requireAuth(["admin"]);
    let users = [...state.users];
    if (params.role) users = users.filter((u) => u.role === params.role);
    users.sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    return { users: users.map((u) => serializeUser(u)) };
  },

  async toggleUserStatus(userId, is_active) {
    const admin = requireAuth(["admin"]);
    const user = state.users.find((u) => u.id === Number(userId));
    if (!user) throw apiError("User not found.", 404);
    if (user.id === admin.id) throw apiError("You cannot deactivate yourself.", 400);
    user.is_active = is_active != null ? Boolean(is_active) : !user.is_active;
    user.updated_at = nowIso();
    return { message: "User status updated.", user: serializeUser(user) };
  },

  async verifyNgo(ngoId, verification_status) {
    const admin = requireAuth(["admin"]);
    const ngo = state.ngo_profiles.find((n) => n.id === Number(ngoId));
    if (!ngo) throw apiError("NGO profile not found.", 404);
    if (!["approved", "rejected", "pending"].includes(verification_status)) {
      throw apiError("Invalid verification_status.", 400);
    }
    const now = nowIso();
    ngo.verification_status = verification_status;
    ngo.verified_by = admin.id;
    ngo.updated_at = now;
    const u = state.users.find((usr) => usr.id === ngo.user_id);
    if (u) {
      u.is_verified = verification_status === "approved";
      u.updated_at = now;
    }
    addNotification({
      user_id: ngo.user_id,
      title: `NGO Verification ${verification_status}`,
      message: `Your organization '${ngo.organization_name}' status is now ${verification_status}.`,
      type: "system",
      related_entity_type: "ngo_profile",
      related_entity_id: ngo.id,
    });
    return { message: `NGO ${verification_status}.`, ngo: { ...ngo } };
  },

  async verifyRequest(requestId, payload) {
    const admin = requireAuth(["admin"]);
    const req = state.emergency_requests.find((r) => r.id === Number(requestId));
    if (!req) throw apiError("Emergency request not found.", 404);
    if (!["pending", "verified"].includes(req.status)) {
      throw apiError(`Cannot modify request with status '${req.status}'.`, 400);
    }

    const now = nowIso();
    if (payload.action === "reject") {
      const reason = String(payload.rejection_reason || "Unable to verify request.").trim();
      req.status = "rejected";
      req.verified_by = admin.id;
      req.rejection_reason = reason;
      req.updated_at = now;
      addNotification({
        user_id: req.citizen_id,
        title: `Request Rejected (${req.request_code})`,
        message: `Reason: ${reason}`,
        type: "status_update",
        related_entity_type: "emergency_request",
        related_entity_id: req.id,
      });
      const serialized = serializeRequest(req);
      emitEvent("request_updated", serialized);
      return { message: "Request rejected.", request: serialized };
    }

    req.status = "verified";
    req.verified_by = admin.id;
    req.rejection_reason = null;
    req.updated_at = now;

    let createdMatch = null;
    if (payload.auto_match !== false) {
      const candidates = computeMatchCandidates(req, 1);
      if (candidates.length > 0) {
        const top = candidates[0];
        const exists = state.resource_matches.some(
          (m) => m.request_id === req.id && m.inventory_id === top.inventory_id && m.status === "proposed"
        );
        if (!exists) {
          createdMatch = {
            id: nextId("resource_matches"),
            request_id: req.id,
            inventory_id: top.inventory_id,
            ngo_id: top.ngo_id,
            matched_quantity: top.matched_quantity,
            match_score: top.match_score,
            distance_km: top.distance_km,
            match_type: "ai_auto",
            status: "proposed",
            matched_by: admin.id,
            created_at: now,
            updated_at: now,
          };
          state.resource_matches.push(createdMatch);
          const ngo = state.ngo_profiles.find((n) => n.id === top.ngo_id);
          if (ngo) {
            addNotification({
              user_id: ngo.user_id,
              title: `AI Match Proposed (${req.request_code})`,
              message: `Smart Match (${top.match_score}%) suggests ${top.matched_quantity} ${top.unit} of ${top.item_name}.`,
              type: "match_found",
              related_entity_type: "resource_match",
              related_entity_id: createdMatch.id,
            });
          }
        }
      }
    }

    addNotification({
      user_id: req.citizen_id,
      title: `Request Verified (${req.request_code})`,
      message: "Your emergency request has been verified and prioritized for relief dispatch.",
      type: "request_verified",
      related_entity_type: "emergency_request",
      related_entity_id: req.id,
    });
    notifyRole({
      role: "volunteer",
      title: `New Verified Request (${req.request_code})`,
      message: `${req.priority_tier.toUpperCase()} priority ${req.category} request at ${req.address}.`,
      type: "request_verified",
      related_entity_type: "emergency_request",
      related_entity_id: req.id,
    });

    const serialized = serializeRequest(req);
    emitEvent("request_updated", serialized);
    return {
      message: "Request verified.",
      request: serialized,
      proposed_match: createdMatch ? serializeMatch(createdMatch) : null,
    };
  },

  async getMatchCandidates(requestId) {
    requireAuth(["admin"]);
    const req = state.emergency_requests.find((r) => r.id === Number(requestId));
    if (!req) throw apiError("Emergency request not found.", 404);
    return { request_id: req.id, candidates: computeMatchCandidates(req, 8) };
  },

  async recalculatePriorities() {
    requireAuth(["admin"]);
    const updated = recalculateOpenPriorities();
    return {
      message: `Recalculated AI priorities (${updated} request(s) updated).`,
      updated_count: updated,
    };
  },

  async createManualMatch(requestId, data) {
    const admin = requireAuth(["admin"]);
    const req = state.emergency_requests.find((r) => r.id === Number(requestId));
    if (!req) throw apiError("Emergency request not found.", 404);
    const inv = state.ngo_inventory.find((i) => i.id === Number(data.inventory_id));
    if (!inv) throw apiError("Inventory item not found.", 404);
    const ngo = state.ngo_profiles.find((n) => n.id === inv.ngo_id);
    if (!ngo || ngo.verification_status !== "approved") {
      throw apiError("Selected NGO is not approved.", 400);
    }
    const qty = validatePosInt(data.matched_quantity, "matched_quantity", 1, inv.quantity_available);
    const dist = haversineKm(req.latitude, req.longitude, ngo.warehouse_lat, ngo.warehouse_lng);
    const now = nowIso();

    const match = {
      id: nextId("resource_matches"),
      request_id: req.id,
      inventory_id: inv.id,
      ngo_id: inv.ngo_id,
      matched_quantity: qty,
      match_score: Number(data.match_score ?? 90),
      distance_km: dist,
      match_type: "admin_manual",
      status: "proposed",
      matched_by: admin.id,
      created_at: now,
      updated_at: now,
    };
    state.resource_matches.push(match);
    addNotification({
      user_id: ngo.user_id,
      title: `Admin Assigned Match (${req.request_code})`,
      message: `Please confirm ${qty} ${inv.unit} of ${inv.item_name} for ${req.address}.`,
      type: "match_found",
      related_entity_type: "resource_match",
      related_entity_id: match.id,
    });
    return { message: "Resource match proposed to NGO.", match: serializeMatch(match) };
  },

  async getAdminDeliveries() {
    requireAuth(["admin"]);
    const list = [...state.deliveries]
      .sort((a, b) => (b.assigned_at || "").localeCompare(a.assigned_at || ""))
      .map(serializeDelivery);
    return { deliveries: list };
  },

  async getAdminDonations() {
    requireAuth(["admin"]);
    const donations = [...state.donations]
      .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""))
      .map(serializeDonation);
    const inventory = [...state.ngo_inventory]
      .sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || ""))
      .map(serializeInventory);
    return { donations, inventory };
  },

  async getAdminAnalytics() {
    requireAuth(["admin"]);
    const allReqs = state.emergency_requests;
    const total = allReqs.length;
    const pending = allReqs.filter((r) => r.status === "pending").length;
    const criticalActive = allReqs.filter(
      (r) =>
        r.priority_tier === "critical" &&
        ["pending", "verified", "matched", "assigned", "in_transit"].includes(r.status)
    ).length;
    const delivered = allReqs.filter((r) => r.status === "delivered").length;
    const fulfillmentRate = total ? Math.round((delivered / total) * 1000) / 10 : 0.0;

    const completedDelivs = state.deliveries.filter(
      (d) => d.status === "delivered" && d.delivered_at && d.assigned_at
    );
    const avgDeliveryHours = completedDelivs.length
      ? Math.round(
          (completedDelivs.reduce(
            (sum, d) =>
              sum +
              Math.max(
                0,
                (new Date(d.delivered_at).getTime() - new Date(d.assigned_at).getTime()) / 3600000
              ),
            0
          ) /
            completedDelivs.length) *
            100
        ) / 100
      : 0.0;

    const countBy = (arr, keyFn) => {
      const map = new Map();
      for (const item of arr) {
        const k = keyFn(item);
        map.set(k, (map.get(k) || 0) + 1);
      }
      return Array.from(map.entries());
    };

    const dailyMap = new Map();
    for (const r of allReqs) {
      const day = (r.created_at || "").slice(0, 10) || "today";
      if (!dailyMap.has(day)) dailyMap.set(day, { requests: 0, delivered: 0 });
      const entry = dailyMap.get(day);
      entry.requests += 1;
      if (r.status === "delivered") entry.delivered += 1;
    }

    const matchedByNgo = new Map();
    for (const m of state.resource_matches) {
      matchedByNgo.set(m.ngo_id, (matchedByNgo.get(m.ngo_id) || 0) + m.matched_quantity);
    }

    return {
      kpis: {
        total_requests: total,
        pending_requests: pending,
        critical_active: criticalActive,
        delivered_requests: delivered,
        fulfillment_rate: fulfillmentRate,
        avg_delivery_hours: avgDeliveryHours,
        total_users: state.users.length,
        active_volunteers: state.users.filter((u) => u.role === "volunteer" && u.is_active).length,
        approved_ngos: state.ngo_profiles.filter((n) => n.verification_status === "approved").length,
        pending_ngos: state.ngo_profiles.filter((n) => n.verification_status === "pending").length,
        active_zones: state.disaster_zones.filter((z) => z.status === "active").length,
        total_donations: state.donations.length,
        total_stock_units: state.ngo_inventory.reduce((s, i) => s + (i.quantity_available || 0), 0),
      },
      charts: {
        requests_by_category: countBy(allReqs, (r) => r.category).map(([cat, count]) => ({
          category: cat.charAt(0).toUpperCase() + cat.slice(1),
          count,
        })),
        requests_by_priority: countBy(allReqs, (r) => r.priority_tier).map(([tier, count]) => ({
          tier: tier.charAt(0).toUpperCase() + tier.slice(1),
          count,
        })),
        requests_by_status: countBy(allReqs, (r) => r.status).map(([st, count]) => ({
          status: st.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
          count,
        })),
        daily_trend: Array.from(dailyMap.entries()).map(([date, v]) => ({
          date,
          requests: v.requests,
          delivered: v.delivered,
        })),
        ngo_contributions: state.ngo_profiles
          .filter((n) => n.verification_status === "approved")
          .map((n) => ({
            ngo: n.organization_name,
            matched_units: matchedByNgo.get(n.id) || 0,
          })),
      },
    };
  },

  async exportCsv() {
    requireAuth(["admin"]);
    const header = [
      "Request Code",
      "Title",
      "Category",
      "Quantity",
      "Unit",
      "People Affected",
      "Medical Emergency",
      "AI Priority Score",
      "Priority Tier",
      "Status",
      "Address",
      "Created At",
    ];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [...state.emergency_requests]
      .sort((a, b) => b.ai_priority_score - a.ai_priority_score)
      .map((r) =>
        [
          r.request_code,
          r.title,
          r.category,
          r.quantity_requested,
          r.unit,
          r.people_affected,
          r.has_medical_emergency ? "Yes" : "No",
          r.ai_priority_score,
          r.priority_tier,
          r.status,
          r.address,
          r.created_at,
        ]
          .map(esc)
          .join(",")
      );
    const csv = [header.map(esc).join(","), ...rows].join("\n");
    return new Blob([csv], { type: "text/csv;charset=utf-8;" });
  },

  // ---------------- NOTIFICATIONS ----------------
  async listNotifications() {
    const user = requireAuth();
    const list = state.notifications
      .filter((n) => n.user_id === user.id)
      .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    return {
      notifications: list.slice(0, 50),
      unread_count: list.filter((n) => !n.is_read).length,
    };
  },

  async markNotificationRead(id) {
    const user = requireAuth();
    const n = state.notifications.find((item) => item.id === Number(id) && item.user_id === user.id);
    if (!n) throw apiError("Notification not found.", 404);
    n.is_read = true;
    return { message: "Notification marked as read.", notification: { ...n } };
  },

  async markAllNotificationsRead() {
    const user = requireAuth();
    for (const n of state.notifications) {
      if (n.user_id === user.id) n.is_read = true;
    }
    return { message: "All notifications marked as read." };
  },
};

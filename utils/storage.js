const STORAGE_KEY = "value_usage_items_v1";

function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function safeGetStorage() {
  try {
    return wx.getStorageSync(STORAGE_KEY) || [];
  } catch (err) {
    return [];
  }
}

function saveItems(items) {
  wx.setStorageSync(STORAGE_KEY, items);
}

function listItems() {
  return safeGetStorage().sort((a, b) => {
    const aTime = a.updatedAt || a.createdAt || "";
    const bTime = b.updatedAt || b.createdAt || "";
    return bTime.localeCompare(aTime);
  });
}

function getItem(id) {
  return safeGetStorage().find((item) => item.id === id);
}

function upsertItem(data) {
  const now = new Date().toISOString();
  const items = safeGetStorage();
  if (data.id) {
    const next = items.map((item) => item.id === data.id ? {
      ...item,
      ...data,
      updatedAt: now
    } : item);
    saveItems(next);
    return data.id;
  }

  const id = `item_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  saveItems([{
    ...data,
    id,
    useCount: Number(data.useCount || 0),
    logs: [],
    createdAt: now,
    updatedAt: now
  }, ...items]);
  return id;
}

function deleteItem(id) {
  saveItems(safeGetStorage().filter((item) => item.id !== id));
}

function normalizeSatisfaction(value, fallback) {
  const score = Number(value);
  if (Number.isFinite(score) && score >= 1 && score <= 5) {
    return Math.round(score);
  }
  return fallback || "";
}

function addUseLog(id, payload) {
  const now = new Date().toISOString();
  const data = typeof payload === "object" && payload !== null ? payload : { note: payload };
  const items = safeGetStorage().map((item) => {
    if (item.id !== id) return item;
    const logs = item.logs || [];
    const nextSatisfaction = normalizeSatisfaction(data.satisfaction, item.currentSatisfaction);
    return {
      ...item,
      useCount: Number(item.useCount || 0) + 1,
      currentSatisfaction: nextSatisfaction,
      logs: [{
        id: `log_${Date.now()}`,
        date: getToday(),
        note: data.note || "使用一次",
        satisfaction: nextSatisfaction,
        recoveredGain: Number(data.recoveredGain || 0),
        paybackGain: Number(data.paybackGain || 0),
        createdAt: now
      }, ...logs],
      updatedAt: now
    };
  });
  saveItems(items);
}

module.exports = {
  getToday,
  listItems,
  getItem,
  upsertItem,
  deleteItem,
  addUseLog
};

const THEME_KEY = "value_usage_theme_v1";

const themes = [
  {
    id: "business",
    name: "商务",
    summary: "深蓝、白卡片、强调数据与资产感",
    preview: ["#0f172a", "#2563eb", "#ff7a59"]
  },
  {
    id: "minimal",
    name: "极简",
    summary: "黑白灰、低干扰、适合长期记录",
    preview: ["#111827", "#ffffff", "#9ca3af"]
  },
  {
    id: "anime",
    name: "二次元",
    summary: "粉紫渐变、轻快明亮、适合个性化账本",
    preview: ["#7c3aed", "#f472b6", "#60a5fa"]
  },
  {
    id: "warm",
    name: "暖调生活",
    summary: "暖橙、奶白、适合家庭资产和家具记录",
    preview: ["#7c2d12", "#fb923c", "#fef3c7"]
  }
];

function getThemeId() {
  return wx.getStorageSync(THEME_KEY) || "business";
}

function getThemeClass() {
  return `theme-${getThemeId()}`;
}

function setThemeId(themeId) {
  const exists = themes.some((theme) => theme.id === themeId);
  wx.setStorageSync(THEME_KEY, exists ? themeId : "business");
}

function getThemes() {
  const activeId = getThemeId();
  return themes.map((theme) => ({
    ...theme,
    active: theme.id === activeId
  }));
}

module.exports = {
  themes,
  getThemeId,
  getThemeClass,
  setThemeId,
  getThemes
};

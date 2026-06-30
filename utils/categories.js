const OTHER = "其他";

const categories = [
  {
    name: "电子产品",
    children: ["手机/平板", "电脑/外设", "家电", "影音设备", "摄影设备", "游戏设备", "智能家居", OTHER]
  },
  {
    name: "家具",
    children: ["客厅", "卧室", "书房", "餐厨", "收纳", "人体工学", "户外", OTHER]
  },
  {
    name: "交通出行",
    children: ["汽车用品", "自行车/电动车", "通勤装备", "旅行箱包", "露营装备", OTHER]
  },
  {
    name: "运动健康",
    children: ["健身器材", "按摩护理", "可穿戴", "球类器材", "户外运动", OTHER]
  },
  {
    name: "工具设备",
    children: ["维修工具", "厨房工具", "清洁设备", "办公设备", "创作工具", OTHER]
  },
  {
    name: "收藏爱好",
    children: ["乐器", "模型/手办", "书籍课程", "珠宝饰品", "艺术收藏", OTHER]
  },
  {
    name: OTHER,
    children: [OTHER]
  }
];

function getCategoryNames() {
  return categories.map((item) => item.name);
}

function getSubCategoryNames(categoryName) {
  const hit = categories.find((item) => item.name === categoryName);
  return hit ? hit.children : categories[categories.length - 1].children;
}

function normalizeCategoryForPicker(categoryName) {
  const names = getCategoryNames();
  return names.includes(categoryName) ? categoryName : OTHER;
}

function normalizeSubCategoryForPicker(categoryName, subCategoryName) {
  const names = getSubCategoryNames(categoryName);
  return names.includes(subCategoryName) ? subCategoryName : OTHER;
}

module.exports = {
  OTHER,
  categories,
  getCategoryNames,
  getSubCategoryNames,
  normalizeCategoryForPicker,
  normalizeSubCategoryForPicker
};

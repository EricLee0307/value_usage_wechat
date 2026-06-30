const { getToday, getItem, upsertItem } = require("../../utils/storage");
const {
  OTHER,
  getCategoryNames,
  getSubCategoryNames,
  normalizeCategoryForPicker,
  normalizeSubCategoryForPicker
} = require("../../utils/categories");
const photoTools = require("../../utils/photo");
const themeTools = require("../../utils/theme");

function defaultForm() {
  const category = "电子产品";
  const subCategory = getSubCategoryNames(category)[0];
  return {
    id: "",
    name: "",
    brand: "",
    price: "",
    resalePrice: "",
    photoPath: "",
    photoEdited: false,
    aiPhotoNote: "",
    purchaseDate: getToday(),
    category,
    customCategory: "",
    subCategory,
    customSubCategory: "",
    useCount: 0,
    weeklyTarget: "",
    valuePerUse: "",
    currentSatisfaction: "",
    expectedLifeDays: "1095",
    timeSavedHoursPerWeek: "",
    hourlyValue: "",
    experienceCount: "",
    experienceScore: "",
    sharedUseCount: "",
    relationScore: "",
    note: ""
  };
}

function toNumber(value, fallback) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function deriveSimpleDefaults(form) {
  const price = toNumber(form.price, 0);
  const currentSatisfaction = toNumber(form.currentSatisfaction, 0);
  const valuePerUse = toNumber(form.valuePerUse, 0) || Math.max(10, Math.round(price * 0.02));
  const weeklyTarget = toNumber(form.weeklyTarget, 0) || 1;
  const expectedLifeDays = toNumber(form.expectedLifeDays, 0) || 1095;
  const resalePrice = toNumber(form.resalePrice, 0);
  const experienceScore = form.experienceScore ? toNumber(form.experienceScore, 0) : currentSatisfaction || "";
  const relationScore = form.relationScore ? toNumber(form.relationScore, 0) : "";

  return {
    price,
    resalePrice,
    weeklyTarget,
    valuePerUse,
    currentSatisfaction: form.currentSatisfaction ? currentSatisfaction : "",
    expectedLifeDays,
    timeSavedHoursPerWeek: toNumber(form.timeSavedHoursPerWeek, 0),
    hourlyValue: toNumber(form.hourlyValue, 0),
    experienceCount: toNumber(form.experienceCount, 0),
    experienceScore,
    sharedUseCount: toNumber(form.sharedUseCount, 0),
    relationScore
  };
}

Page({
  data: {
    themeClass: "theme-business",
    form: defaultForm(),
    categoryNames: getCategoryNames(),
    subCategoryNames: getSubCategoryNames("电子产品"),
    categoryIndex: 0,
    subCategoryIndex: 0,
    isCustomCategory: false,
    isCustomSubCategory: false,
    showAdvanced: false,
    showPhotoPanel: false,
    photoAbilityText: "检测中"
  },

  onShow() {
    this.setData({
      themeClass: themeTools.getThemeClass(),
      photoAbilityText: photoTools.getPhotoAbilityText()
    });
  },

  onLoad(options) {
    if (!options.id) return;
    const item = getItem(options.id);
    if (!item) return;

    const categoryNames = getCategoryNames();
    const pickerCategory = normalizeCategoryForPicker(item.category);
    const categoryIndex = Math.max(0, categoryNames.indexOf(pickerCategory));
    const subCategoryNames = getSubCategoryNames(pickerCategory);
    const pickerSubCategory = normalizeSubCategoryForPicker(pickerCategory, item.subCategory);
    const subCategoryIndex = Math.max(0, subCategoryNames.indexOf(pickerSubCategory));

    this.setData({
      form: {
        ...defaultForm(),
        ...item,
        category: pickerCategory,
        customCategory: pickerCategory === OTHER ? item.category : "",
        subCategory: pickerSubCategory,
        customSubCategory: pickerSubCategory === OTHER ? item.subCategory : ""
      },
      categoryIndex,
      subCategoryNames,
      subCategoryIndex,
      isCustomCategory: pickerCategory === OTHER,
      isCustomSubCategory: pickerSubCategory === OTHER,
      showAdvanced: true
    });
  },

  onInput(event) {
    const key = event.currentTarget.dataset.key;
    this.setData({ [`form.${key}`]: event.detail.value });
  },

  onDateChange(event) {
    this.setData({ "form.purchaseDate": event.detail.value });
  },

  toggleAdvanced() {
    this.setData({ showAdvanced: !this.data.showAdvanced });
  },

  onCategoryChange(event) {
    const categoryIndex = Number(event.detail.value);
    const category = this.data.categoryNames[categoryIndex];
    const subCategoryNames = getSubCategoryNames(category);
    const isCustomCategory = category === OTHER;
    this.setData({
      categoryIndex,
      subCategoryNames,
      subCategoryIndex: 0,
      isCustomCategory,
      isCustomSubCategory: subCategoryNames[0] === OTHER,
      "form.category": category,
      "form.customCategory": isCustomCategory ? this.data.form.customCategory : "",
      "form.subCategory": subCategoryNames[0],
      "form.customSubCategory": ""
    });
  },

  onSubCategoryChange(event) {
    const subCategoryIndex = Number(event.detail.value);
    const subCategory = this.data.subCategoryNames[subCategoryIndex];
    this.setData({
      subCategoryIndex,
      isCustomSubCategory: subCategory === OTHER,
      "form.subCategory": subCategory,
      "form.customSubCategory": subCategory === OTHER ? this.data.form.customSubCategory : ""
    });
  },

  openPhotoPanel() {
    this.setData({ showPhotoPanel: true });
  },

  closePhotoPanel() {
    this.setData({ showPhotoPanel: false });
  },

  onPhotoSaved(photoPath, edited) {
    this.setData({
      "form.photoPath": photoPath,
      "form.photoEdited": Boolean(edited),
      showPhotoPanel: true
    });
  },

  choosePhoto() {
    photoTools.choosePhoto((photoPath, edited) => this.onPhotoSaved(photoPath, edited));
  },

  previewPhoto() {
    photoTools.previewPhoto(this.data.form.photoPath);
  },

  editPhoto() {
    photoTools.openEditorPage(this.data.form.photoPath, (photoPath, edited) => this.onPhotoSaved(photoPath, edited));
  },

  removePhoto() {
    wx.showModal({
      title: "移除图片",
      content: "只会移除这件物品的图片，不会删除物品记录。",
      confirmColor: "#c34b3f",
      success: (res) => {
        if (!res.confirm) return;
        this.setData({
          "form.photoPath": "",
          "form.photoEdited": false,
          "form.aiPhotoNote": "",
          showPhotoPanel: false
        });
      }
    });
  },

  generateAiPhotoSuggestion() {
    const form = this.data.form;
    if (!form.photoPath) {
      wx.showToast({ title: "请先添加图片", icon: "none" });
      return;
    }
    const category = this.data.isCustomCategory ? form.customCategory : form.category;
    const subCategory = this.data.isCustomSubCategory ? form.customSubCategory : form.subCategory;
    const parts = [
      category ? `分类建议：${category}${subCategory ? ` / ${subCategory}` : ""}` : "",
      form.brand ? `品牌已填写：${form.brand}` : "品牌可从商品标识或铭牌补全",
      "建议保留正面、铭牌、发票/保修凭证三类照片",
      form.photoEdited ? "当前图片已编辑，可作为封面图" : "建议裁剪出主体后再保存为封面"
    ].filter(Boolean);
    this.setData({ "form.aiPhotoNote": parts.join("；") });
  },

  applyPhotoNoteToMemo() {
    const note = this.data.form.aiPhotoNote;
    if (!note) return;
    const current = this.data.form.note || "";
    const next = current ? `${current}\n${note}` : note;
    this.setData({ "form.note": next });
    wx.showToast({ title: "已加入备注", icon: "success" });
  },

  save() {
    const form = this.data.form;
    const category = this.data.isCustomCategory ? form.customCategory.trim() : form.category;
    const subCategory = this.data.isCustomSubCategory ? form.customSubCategory.trim() : form.subCategory;
    const satisfaction = Number(form.currentSatisfaction || 0);
    const experienceScore = Number(form.experienceScore || 0);
    const relationScore = Number(form.relationScore || 0);

    if (!form.name.trim()) {
      wx.showToast({ title: "请填写名称", icon: "none" });
      return;
    }
    if (!Number(form.price)) {
      wx.showToast({ title: "请填写购买金额", icon: "none" });
      return;
    }
    if (!category) {
      wx.showToast({ title: "请填写分类", icon: "none" });
      return;
    }
    if (form.currentSatisfaction && (satisfaction < 1 || satisfaction > 5)) {
      wx.showToast({ title: "满意度请填 1-5", icon: "none" });
      return;
    }
    if (form.experienceScore && (experienceScore < 1 || experienceScore > 5)) {
      wx.showToast({ title: "体验评分请填 1-5", icon: "none" });
      return;
    }
    if (form.relationScore && (relationScore < 1 || relationScore > 5)) {
      wx.showToast({ title: "关系评分请填 1-5", icon: "none" });
      return;
    }

    const derived = deriveSimpleDefaults(form);
    const id = upsertItem({
      ...form,
      ...derived,
      name: form.name.trim(),
      brand: form.brand.trim(),
      category,
      subCategory,
      customCategory: "",
      customSubCategory: "",
      useCount: toNumber(form.useCount, 0)
    });
    wx.showToast({ title: "已保存", icon: "success" });
    wx.redirectTo({ url: `/pages/item-detail/item-detail?id=${id}` });
  }
});

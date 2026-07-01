const { getItem, upsertItem, addUseLog, deleteItem } = require("../../utils/storage");
const { buildMetrics, money, percent, fixed, score } = require("../../utils/metrics");
const photoTools = require("../../utils/photo");
const themeTools = require("../../utils/theme");

Page({
  data: {
    themeClass: "theme-business",
    id: "",
    item: null,
    metrics: {},
    logs: [],
    showPhotoPanel: false,
    photoAbilityText: "检测中",
    priceText: "¥0",
    resalePriceText: "¥0",
    usageRateText: "0%",
    paybackRateText: "0%",
    resaleRateText: "0%",
    costPerUseText: "¥0",
    netCostPerUseText: "¥0",
    remainingText: "¥0",
    expectedUsesText: "0",
    frequencyText: "0.0",
    valuePerUseText: "¥0",
    timeValueText: "¥0",
    experienceValueText: "¥0",
    socialValueText: "¥0",
    totalRecoveredText: "¥0",
    nextUseGainText: "¥0",
    nextPaybackGainText: "+0%",
    valueScoreText: "0",
    satisfactionText: "未评分",
    marginalUtilityText: "0.0",
    decayRateText: "0%",
    valueScoreWidth: 0
  },

  onLoad(options) {
    this.setData({ id: options.id || "" });
  },

  onShow() {
    this.setData({
      themeClass: themeTools.getThemeClass(),
      photoAbilityText: photoTools.getPhotoAbilityText()
    });
    this.refresh();
  },

  refresh() {
    const item = getItem(this.data.id);
    if (!item) {
      wx.showToast({ title: "物品不存在", icon: "none" });
      wx.navigateBack();
      return;
    }
    const metrics = buildMetrics(item);
    this.setData({
      item,
      metrics,
      logs: item.logs || [],
      priceText: money(item.price),
      resalePriceText: money(item.resalePrice),
      usageRateText: percent(metrics.usageRate),
      paybackRateText: percent(metrics.paybackRate),
      resaleRateText: percent(metrics.resaleRate),
      costPerUseText: money(metrics.costPerUse),
      netCostPerUseText: money(metrics.netCostPerUse),
      remainingText: money(metrics.remaining),
      expectedUsesText: metrics.expectedUses.toFixed(1),
      frequencyText: fixed(metrics.useFrequencyPerWeek, 1),
      valuePerUseText: money(metrics.valuePerUse),
      timeValueText: money(metrics.timeValue),
      experienceValueText: money(metrics.experienceValue),
      socialValueText: money(metrics.socialValue),
      totalRecoveredText: money(metrics.totalRecovered),
      nextUseGainText: money(metrics.nextUseGain),
      nextPaybackGainText: `+${fixed(metrics.nextPaybackGain, 1)}%`,
      valueScoreText: score(metrics.valueScore),
      satisfactionText: metrics.satisfactionAverage ? fixed(metrics.satisfactionAverage, 1) : "未评分",
      marginalUtilityText: `${metrics.marginalUtility >= 0 ? "+" : ""}${fixed(metrics.marginalUtility, 1)}`,
      decayRateText: percent(metrics.decayRate),
      valueScoreWidth: Math.max(4, Math.min(100, metrics.valueScore))
    });
  },

  openPhotoPanel() {
    this.setData({ showPhotoPanel: true });
  },

  closePhotoPanel() {
    this.setData({ showPhotoPanel: false });
  },

  logUse() {
    const beforeMetrics = buildMetrics(this.data.item);
    wx.showModal({
      title: "本次满意度",
      editable: true,
      placeholderText: "1-5 分，可留空沿用当前满意度",
      confirmText: "记录",
      success: (res) => {
        if (!res.confirm) return;
        const input = res.content ? res.content.trim() : "";
        const satisfaction = input ? Number(input) : this.data.item.currentSatisfaction;
        if (input && (!Number.isFinite(satisfaction) || satisfaction < 1 || satisfaction > 5)) {
          wx.showToast({ title: "满意度请填 1-5", icon: "none" });
          return;
        }

        const tempItem = {
          ...this.data.item,
          useCount: Number(this.data.item.useCount || 0) + 1,
          currentSatisfaction: satisfaction || this.data.item.currentSatisfaction,
          logs: [{
            satisfaction: satisfaction || this.data.item.currentSatisfaction
          }, ...(this.data.item.logs || [])]
        };
        const afterMetrics = buildMetrics(tempItem);
        const recoveredGain = Math.max(0, afterMetrics.totalRecovered - beforeMetrics.totalRecovered);
        const paybackGain = Math.max(0, afterMetrics.paybackRate - beforeMetrics.paybackRate);

        addUseLog(this.data.id, {
          note: "使用一次",
          satisfaction,
          recoveredGain,
          paybackGain
        });
        wx.showToast({
          title: `回收${money(recoveredGain)} ${paybackGain > 0 ? `+${fixed(paybackGain, 1)}%` : ""}`,
          icon: "none"
        });
        this.refresh();
      }
    });
  },

  choosePhoto() {
    photoTools.choosePhoto((photoPath, edited) => this.saveEditedPhoto(photoPath, edited));
  },

  previewPhoto() {
    const item = this.data.item;
    if (!item || !item.photoPath) return;
    photoTools.previewPhoto(item.photoPath);
  },

  editPhoto() {
    const item = this.data.item;
    photoTools.openEditorPage(item && item.photoPath, (photoPath, edited) => this.saveEditedPhoto(photoPath, edited));
  },

  saveEditedPhoto(photoPath, edited) {
    upsertItem({
      ...this.data.item,
      photoPath,
      photoEdited: Boolean(edited)
    });
    wx.showToast({ title: edited ? "图片已编辑" : "图片已更新", icon: "success" });
    this.refresh();
    this.setData({ showPhotoPanel: true });
  },

  removePhoto() {
    wx.showModal({
      title: "移除图片",
      content: "只会移除图片，不会删除物品记录。",
      confirmColor: "#c34b3f",
      success: (res) => {
        if (!res.confirm) return;
        upsertItem({
          ...this.data.item,
          photoPath: "",
          photoEdited: false,
          aiPhotoNote: ""
        });
        this.setData({ showPhotoPanel: false });
        this.refresh();
      }
    });
  },

  generateAiPhotoSuggestion() {
    const item = this.data.item;
    if (!item || !item.photoPath) {
      wx.showToast({ title: "请先添加图片", icon: "none" });
      return;
    }
    const parts = [
      `${item.category} / ${item.subCategory}`,
      item.brand ? `品牌：${item.brand}` : "品牌未填写",
      item.photoEdited ? "封面已编辑，可优先展示" : "建议裁剪主体后作为封面",
      "可追加铭牌、发票、保修卡照片，后续用于 AI 自动补全"
    ];
    upsertItem({ ...item, aiPhotoNote: parts.join("；") });
    wx.showToast({ title: "建议已生成", icon: "success" });
    this.refresh();
  },

  edit() {
    wx.navigateTo({ url: `/pages/item-form/item-form?id=${this.data.id}` });
  },

  remove() {
    wx.showModal({
      title: "删除物品",
      content: "删除后无法恢复本地记录。",
      confirmColor: "#c34b3f",
      success: (res) => {
        if (!res.confirm) return;
        deleteItem(this.data.id);
        wx.navigateBack();
      }
    });
  }
});

const themeTools = require("../../utils/theme");

Page({
  data: {
    themeClass: "theme-business",
    themes: []
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    this.setData({
      themeClass: themeTools.getThemeClass(),
      themes: themeTools.getThemes()
    });
  },

  chooseTheme(event) {
    const id = event.currentTarget.dataset.id;
    themeTools.setThemeId(id);
    this.refresh();
    wx.showToast({ title: "界面风格已切换", icon: "success" });
  }
});

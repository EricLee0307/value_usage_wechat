const photoTools = require("../../utils/photo");
const themeTools = require("../../utils/theme");

Page({
  data: {
    themeClass: "theme-business",
    srcPath: "",
    draftPath: "",
    rotateDeg: 0,
    abilityText: "检测中"
  },

  onLoad(options) {
    const srcPath = wx.getStorageSync("image_editor_source_v1") || decodeURIComponent(options.src || "");
    this.setData({
      themeClass: themeTools.getThemeClass(),
      srcPath,
      draftPath: srcPath,
      abilityText: photoTools.getPhotoAbilityText()
    });
  },

  editOriginal() {
    const current = this.data.draftPath || this.data.srcPath;
    if (typeof wx.editImage === "function") {
      wx.editImage({
        src: current,
        success: (res) => this.setDraft(res.tempFilePath || res.tempImagePath || current),
        fail: () => this.cropSquare()
      });
      return;
    }
    this.cropSquare();
  },

  cropSquare() {
    const current = this.data.draftPath || this.data.srcPath;
    if (typeof wx.cropImage === "function") {
      wx.cropImage({
        src: current,
        cropScale: "1:1",
        success: (res) => this.setDraft(res.tempFilePath || res.tempImagePath || current),
        fail: () => {
          wx.showToast({ title: "裁剪未完成", icon: "none" });
        }
      });
      return;
    }
    wx.showToast({ title: "当前环境不支持裁剪", icon: "none" });
  },

  rotatePreview() {
    const next = (this.data.rotateDeg + 90) % 360;
    this.setData({ rotateDeg: next });
    wx.showToast({ title: "仅旋转参考，保存旋转请用原图编辑", icon: "none" });
  },

  resetDraft() {
    this.setData({
      draftPath: this.data.srcPath,
      rotateDeg: 0
    });
  },

  setDraft(tempFilePath) {
    photoTools.savePhoto(tempFilePath, true, (savedPath) => {
      this.setData({
        draftPath: savedPath,
        rotateDeg: 0
      });
    });
  },

  cancel() {
    wx.navigateBack();
  },

  confirm() {
    const photoPath = this.data.draftPath || this.data.srcPath;
    const eventChannel = this.getOpenerEventChannel && this.getOpenerEventChannel();
    if (eventChannel && eventChannel.emit) {
      eventChannel.emit("imageConfirmed", { photoPath });
    }
    wx.navigateBack();
  }
});

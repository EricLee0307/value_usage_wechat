function savePhoto(tempFilePath, edited, onSaved) {
  const done = (photoPath) => {
    if (typeof onSaved === "function") {
      onSaved(photoPath, Boolean(edited));
    }
  };

  wx.saveFile({
    tempFilePath,
    success: (res) => done(res.savedFilePath),
    fail: () => done(tempFilePath)
  });
}

function choosePhoto(onSaved) {
  wx.chooseMedia({
    count: 1,
    mediaType: ["image"],
    sourceType: ["album", "camera"],
    success: (res) => {
      const file = res.tempFiles && res.tempFiles[0];
      if (file && file.tempFilePath) savePhoto(file.tempFilePath, false, onSaved);
    },
    fail: () => {
      wx.chooseImage({
        count: 1,
        sourceType: ["album", "camera"],
        success: (res) => savePhoto(res.tempFilePaths[0], false, onSaved)
      });
    }
  });
}

function previewPhoto(photoPath) {
  if (!photoPath) return;
  wx.previewImage({ urls: [photoPath], current: photoPath });
}

function openEditorPage(photoPath, onConfirmed) {
  if (!photoPath) {
    choosePhoto((nextPath) => openEditorPage(nextPath, onConfirmed));
    return;
  }

  wx.setStorageSync("image_editor_source_v1", photoPath);
  wx.navigateTo({
    url: "/pages/image-editor/image-editor",
    events: {
      imageConfirmed: (data) => {
        if (data && data.photoPath && typeof onConfirmed === "function") {
          onConfirmed(data.photoPath, true);
        }
      }
    }
  });
}

function getPhotoAbilityText() {
  const canEdit = typeof wx.editImage === "function";
  const canCrop = typeof wx.cropImage === "function";
  if (canEdit) return "支持原图编辑、裁剪与确认";
  if (canCrop) return "支持裁剪与确认，暂不支持原图编辑";
  return "支持预览确认，暂不支持裁剪编辑";
}

module.exports = {
  choosePhoto,
  openEditorPage,
  previewPhoto,
  savePhoto,
  getPhotoAbilityText
};

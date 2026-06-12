const logService = require('../../services/logService.js');

Page({
  data: {
    desc: '',
    tempImagePath: '',
    logList: [],
    currentTime: '' // 界面显示的当前时间
  },

  onLoad() {
    this.loadLogs();
  },

  onShow() {
    this.loadLogs();
    this.updateTime();
  },

  // 获取当前时间
  updateTime() {
    const now = new Date();
    const timeStr = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    this.setData({ currentTime: timeStr });
  },

  // 监听输入
  onInput(e) {
    this.setData({ desc: e.detail.value });
  },

  // 选择照片
  chooseImage() {
    if (this.data.tempImagePath) return; // 已有图片则不触发
    
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ tempImagePath: res.tempFiles[0].tempFilePath });
      }
    });
  },

  // 点击红叉删除图片
  clearImage() {
    this.setData({ tempImagePath: '' });
  },

  // 提交发布
  async submitLog() {
    const { desc, tempImagePath, currentTime } = this.data;

    if (!tempImagePath || !desc.trim()) {
      wx.showToast({ title: '请完善照片和简介', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '添加中...', mask: true });

    try {
      // 1. 上传图片至云存储
      const ext = tempImagePath.split('.').pop();
      const cloudPath = `note_images/${Date.now()}_${Math.floor(Math.random() * 1000)}.${ext}`;
      
      const uploadRes = await wx.cloud.uploadFile({
        cloudPath: cloudPath,
        filePath: tempImagePath
      });

      // 2. 存入数据库
      await logService.addLog({
        info: desc,
        imageUrl: uploadRes.fileID,
        createTime: currentTime
      });

      // 3. 重置表单并刷新
      this.setData({
        desc: '',
        tempImagePath: ''
      });
      this.updateTime(); // 刷新时间
      await this.loadLogs(); // 重新拉取列表

      wx.hideLoading();
      wx.showToast({ title: '添加成功', icon: 'success' });

    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: '添加失败', icon: 'error' });
      console.error(err);
    }
  },

  // 加载列表数据
  async loadLogs() {
    const list = await logService.getLogs();
    this.setData({ logList: list });
  }
});
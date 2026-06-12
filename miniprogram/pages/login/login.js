const userService = require('../../services/userService.js');

Page({
  data: {
    avatarUrl: '',
    nickName: '',
    height: '',
    weight: '',
    age: '',
    genderRange: ['男', '女'],
    gender: '男' // 默认性别
  },

  // 获取并上传头像
  async onChooseAvatar(e) {
    const localAvatarUrl = e.detail.avatarUrl;
    if (!localAvatarUrl) return;

    this.setData({ avatarUrl: localAvatarUrl });
    wx.showLoading({ title: '处理头像中...' });

    try {
      const cloudPath = `avatars/${Date.now()}-${Math.floor(Math.random() * 1000)}.jpg`;
      const uploadRes = await wx.cloud.uploadFile({
        cloudPath: cloudPath,
        filePath: localAvatarUrl
      });
      
      this.setData({ avatarUrl: uploadRes.fileID });
      wx.hideLoading();
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: '头像上传失败', icon: 'error' });
      console.error(err);
    }
  },

  // 输入数据
  onInputNickname(e) { this.setData({ nickName: e.detail.value }); },
  onInputHeight(e) { this.setData({ height: e.detail.value }); },
  onInputWeight(e) { this.setData({ weight: e.detail.value }); },
  onInputAge(e) { this.setData({ age: e.detail.value }); },
  
  onGenderChange(e) {
    const index = e.detail.value;
    this.setData({ gender: this.data.genderRange[index] });
  },

  // 提交登录
  async handleLogin() {
    const { avatarUrl, nickName, height, weight, age, gender } = this.data;


    if (!avatarUrl || !nickName) {
      wx.showToast({ title: '请完善头像和昵称', icon: 'none' });
      return;
    }
    if (!height || !weight || !age) {
      wx.showToast({ title: '请填完身体数据哦', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '正在为您登录...', mask: true });

    try {
      // 所有数据写入服务层
      const isSuccess = await userService.updateUserProfile({
        avatarUrl,
        nickName,
        height: parseInt(height),
        weight: parseFloat(weight),
        age: parseInt(age),
        gender: gender
      });

      if (isSuccess) {
        wx.setStorageSync('is_logged_in', true); // 存入登录记录
        
        wx.hideLoading();
        wx.showToast({ title: '登录成功！', icon: 'success' });

        setTimeout(() => {
          wx.switchTab({ url: '/pages/main/main' });
        }, 1500);
      } else {
        wx.hideLoading();
        wx.showToast({ title: '网络开小差了', icon: 'error' });
      }
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: '登录失败', icon: 'error' });
    }
  }
});
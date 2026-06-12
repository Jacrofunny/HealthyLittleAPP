/* pages/mine/mine.js */

/* 引入用户服务层 */
const userService = require('../../services/userService.js');

Page({
  /* 页面初始数据 */
  data: {
    isEditing: false,     /* 控制编辑状态 */
    genderRange: ['男', '女'], 
    genderIndex: 0,
    userInfo: {
      height: 175,
      weight: 65,
      age: 24,
      gender: '男',
      avatarUrl: '',
      nickName: ''
    }
  },

  async onShow() {
    /* 从服务层获取数据 */
    const profile = await userService.getUserProfile();
    if (profile) {
      console.log('用户身体数据：',profile);
      this.setData({
        userInfo: profile,
        genderIndex: profile.gender === '女' ? 1 : 0
      });
    }
  },

  /* 微信头像选择回调 */
  async onChooseAvatar(e)
  {
    const localAvatarUrl = e.detail.avatarUrl;
    if(!localAvatarUrl) return ;

    wx.showLoading({title: '同步头像中...',});

    /* 生成云端存储路径 */
    const cloudPath = `avatars/${Date.now()}-${Math.floor(Math.random()*1000)}.jpg`;

    try{
      /* 上传图片到云存储 */
      const uploadRes = await wx.cloud.uploadFile({
        cloudPath:cloudPath,
        filePath:localAvatarUrl
      });
      
      /* 获取云端文件ID */
      const cloudAvatarId = uploadRes.fileID;
      console.log("头像上传成功！");

      /* 更新本地数据路径 */
      const updatedUserInfo = {
        ...this.data.userInfo,
        avatarUrl:cloudAvatarId  
      };

      this.setData({
        userInfo:updatedUserInfo
      });
      
      /* 同步更新云数据库 */
      await userService.updateUserProfile(updatedUserInfo);
      wx.hideLoading();
      wx.showToast({ title: '头像已同步', icon: 'success' });

    }catch (err) {
      wx.hideLoading();
      console.error('头像上传或同步失败:', err);
    }
  },

  /* 处理昵称输入值 */
  onInputNickname(e){
    const inputName = e.detail.value;
    if(!inputName) return ;
    
    /* 组装最新用户信息 */
    const updatedUserInfo ={
      ...this.data.userInfo,
      nickName:inputName
    };

    this.setData({
      userInfo:updatedUserInfo
    });
  },

  /* 切换编辑和保存状态 */
  async toggleEditMode() {
    /* 处于编辑状态则保存 */
    if (this.data.isEditing) {
      wx.showLoading({ title: '正在同步云端...', });
      
      /* 数据同步至云端本地 */
      const isSuccess = await userService.updateUserProfile(this.data.userInfo);
      
      wx.hideLoading();
      if (isSuccess) {
        wx.showToast({ title: '健康档案已更新', icon: 'success' });
      } else {
        wx.showToast({ title: '更新失败，请重试', icon: 'none' });
      }
      
      this.setData({ isEditing: false }); 
    } 
    /* 处于展示状态则编辑 */
    else {
      this.setData({ isEditing: true }); 
    }
  },

  /* 监听身高输入 */
  onInputHeight(e) {
    this.setData({ 'userInfo.height': e.detail.value });
  },
  
  /* 监听体重输入 */
  onInputWeight(e) {
    this.setData({ 'userInfo.weight': e.detail.value });
  },
  
  /* 监听年龄输入 */
  onInputAge(e) {
    this.setData({ 'userInfo.age': e.detail.value });
  },
  
  /* 监听性别选择器 */
  onGenderChange(e) {
    const selectedGender = this.data.genderRange[e.detail.value];
    this.setData({
      genderIndex: e.detail.value,
      'userInfo.gender': selectedGender
    });
  }
});
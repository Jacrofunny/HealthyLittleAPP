// 引入饮食服务工具
const healthService = require('../../services/healthService.js');
// 引入通用工具类
const util = require('../../utils/util.js'); 
// 引入公共食物库
const foodLibrary = require('../../utils/food.js'); 

Page({
  data: {
    todayDate: '',      // 今日日期
    totalCalorie: 0,    // 今日总热量
    foodList: [],       // 今日饮食清单

    foodRange: [],      // 食物下拉列表
    foodIndex: -1,      // 食物选中索引
    foodWeight: ''      // 输入的克数
  },

  async onLoad() {
    // 设置今日日期
    const today = util.getFormattedDate();
    this.setData({ todayDate: today });

    // 初始化食物下拉选项
    const names = foodLibrary.foodList.map(item => item.name);
    this.setData({
      foodRange: names
    });

    // 优先读取本地缓存
    const cacheKey = `diet_list_${today}`;
    const localCache = wx.getStorageSync(cacheKey);

    if (localCache && localCache.length > 0) {
      console.log('📦 [本地缓存] 成功抓取今日饮食流水，实现 0ms 秒开');
      let sum = 0;
      localCache.forEach(item => sum += Number(item.calorie));
      this.setData({
        foodList: localCache,
        totalCalorie: sum
      });
      return; // 有缓存则拦截请求
    }

    // 无缓存则请求云端
    wx.showLoading({ title: '正在拉取清单...' });
    const list = await healthService.getTodayDietList(today);
    
    let sum = 0;
    list.forEach(item => sum += Number(item.calorie));

    this.setData({
      foodList: list,
      totalCalorie: sum
    });

    // 写入本地缓存
    if (list.length > 0) {
      wx.setStorageSync(cacheKey, list);
    }
    wx.hideLoading();
  },

  // 食物选择变更
  onFoodChange(e) { 
    this.setData({ foodIndex: parseInt(e.detail.value) }); 
  },

  // 克数输入变更
  onInputWeight(e) { 
    this.setData({ foodWeight: e.detail.value }); 
  },

  // 添加饮食记录
  addFoodRecord() {
    const { foodIndex, foodWeight, foodRange } = this.data;

    if (foodIndex === -1) {
      wx.showToast({ title: '请先选择食物种类', icon: 'none' });
      return;
    }
    const weight = Math.abs(parseInt(foodWeight));
    if (!weight) {
      wx.showToast({ title: '请输入食用克数', icon: 'none' });
      return;
    }

    // 获取百克热量
    const selectedFoodObj = foodLibrary.foodList[foodIndex];
    const kcalPer100g = selectedFoodObj.kcalPer100g;

    // 计算实际总热量
    const finalCalorie = Math.round((weight / 100) * kcalPer100g);

    const timeStr = util.getFormattedTime();

    // 组装新记录对象
    const newFoodItem = {
      name: `${selectedFoodObj.name} (${weight}g)`, 
      calorie: finalCalorie,                       
      time: timeStr,
      date: this.data.todayDate
    };

    const newList = [...this.data.foodList, newFoodItem];
    
    // 更新列表与总热量
    this.setData({
      foodList: newList,
      totalCalorie: this.data.totalCalorie + finalCalorie,
      foodIndex: -1, // 重置选择器
      foodWeight: '' // 清空输入框
    });

    // 更新本地缓存
    wx.setStorageSync(`diet_list_${this.data.todayDate}`, newList);
  },

  // 删除饮食记录
  deleteFoodItem(e) {
    const index = e.currentTarget.dataset.index;
    let newList = [...this.data.foodList];
    const deletedItem = newList.splice(index, 1)[0];

    // 更新列表与总热量
    this.setData({
      foodList: newList,
      totalCalorie: this.data.totalCalorie - deletedItem.calorie
    });

    // 更新本地缓存
    wx.setStorageSync(`diet_list_${this.data.todayDate}`, newList);
  },

  // 同步云端并返回
  async saveAndSyncToCloud() {
    wx.showLoading({ title: '正在同步大看板...' });
    
    const success = await healthService.syncIntakeToCloud(
      this.data.todayDate, 
      this.data.foodList, 
      this.data.totalCalorie
    );

    wx.hideLoading();
    
    if (success) {
      wx.showToast({ title: '同步成功！', icon: 'success' });
      setTimeout(() => {
        wx.navigateBack(); 
      }, 1000);
    }
  }
});
/* 首页逻辑 */
const tipService = require('../../services/tipService.js');
const weatherService = require('../../services/weatherService.js');
const healthService = require('../../services/healthService.js');
const planService = require("../../services/planService.js");

Page({

  /* 初始数据 */
  data: {
    tipData:null,
    sportData:{
      homeCurrentSteps: 0,
      homeTargetSteps: 8000,
      progressPercent: 0
    },
    weatherData:{
      city:{
        province:'',
        adm2:'',
        district:''
      },
      temp:0,
      weather:'',
      winddir:'',
      windscale:'',
      humidity:'',
      pressure:'',
      advice:'',
    },
    calorieData:{
      consumption:1200,
      advConsume:600,
      intake:450,
      advIntake:2000,
      burned:0
    },
  },

  /* 获取贴士 */
  async getTips(){
    const tip = await tipService.fetchRandomTip();
    this.setData({
      tipData:tip
    });
  },

  /* 获取天气 */
  async getWeather(){
    const res = await weatherService.getWeatherInfo();
    if(res)
    {
      console.log(res);
      this.setData({
        weatherData:{
          weather:res.weather,
          temp:res.temperature,
          advice:res.advice,
          winddir:res.windDir,
          windscale:res.windscale,
          humidity:res.humidity,
          pressure:res.pressure,
          city:{
            province:res.city.adm1,
            adm2:res.city.adm2,
            district:res.city.name
          }
        }
      });
    }
    else{
      console.log("获取天气数据失败！");
    }
  },

  /* 获建议热量 */
  async getcalorieData(){
    const calData = await healthService.calcCalorie();
    const fixedIntake = Math.floor(calData.advIntake);
    const fiexdConsume = Math.floor(calData.advConsume);
    this.setData({
      'calorieData.advConsume':fiexdConsume,
      'calorieData.advIntake':fixedIntake
    });
  },

  /* 页面加载 */
  async onLoad(options) {
     this.getTips() /* 启动加载 */
     this.getWeather();
     this.getcalorieData();
      /* 获取步数 */
      this.getMainPageSteps();
      /* 检查登录 */
      this.checkLogin(); 
  },

  /* 校验登录 */
  checkLogin(){
    const hasLogin = wx.getStorageSync('is_logged_in');
    if (!hasLogin) {
      /* 未登录跳转 */
      wx.reLaunch({
        url: '/pages/login/login'
      });
      return;
    }
  },

  /* 初次渲染 */
  onReady() {

  },

  /* 页面显示 */
 async onShow() {

  if (wx.getStorageSync('is_logged_in')) {  /* 验证登录 */

    /* 算总卡路里 */
    const totalCalorie = healthService.getTodayTotalCalorie()||0;
 
      this.setData({
        'calorieData.intake':totalCalorie
      });

      /* 获步数时长 */
      const currentSteps = wx.getStorageSync('user_current_steps')||0;
      const currentDuration = wx.getStorageSync('user_current_duration')||0;

      const burnedCalorie = await healthService.calculateSportBurnCalories(currentSteps,currentDuration);

      this.setData({
        'calorieData.burned':burnedCalorie
      });

    }
  },
  
  /* 刷新步数 */
  async getMainPageSteps() {
    try {
      /* 获真实步数 */
      const realSteps = await planService.getSteps() || 0;
      
      /* 存入缓存 */
      wx.setStorageSync('user_current_steps', realSteps);

      /* 获目标步数 */
      const targetSteps = wx.getStorageSync('user_target_steps') || 8000;

      const percent = Math.min(Math.round((realSteps / targetSteps) * 100), 100) || 0;

      /* 更新百分比 */
      this.setData({
        'sportData.homeCurrentSteps': realSteps,
        'sportData.homeTargetSteps': targetSteps,
        'sportData.progressPercent': percent
      });

      console.log(`🏠 [首页步数刷新] 真实步数:${realSteps}, 目标:${targetSteps}, 圆环进度:${percent}%`);

    } catch (err) {
      console.error("❌ 首页获取步数失败:", err);
    }
  },

  /* 跳卡路里页 */
  toCalorieRecord() {
    wx.navigateTo({
      url: '/pages/intake-detail/intake-detail' 
    });
  },

  /* 页面隐藏 */
  onHide() {

  },

  /* 页面卸载 */
  onUnload() {

  },

  /* 下拉刷新 */
  onPullDownRefresh() {

  },

  /* 上拉触底 */
  onReachBottom() {

  },

  /* 转发分享 */
  onShareAppMessage() {

  }
})
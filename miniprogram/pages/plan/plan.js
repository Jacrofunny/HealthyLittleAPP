const planService = require('../../services/planService.js');
const util = require('../../utils/util.js');
const userService = require('../../services/userService.js');

Page({
  /**
   * 页面初始数据
   */
  data: {
    weekProgressPercent: 0, // 周进度百分比
    weeklyPlanList: [],     // 本周计划列表
    currentDayIndex: 0,     // 当前天数索引

    durationRange: ['10分钟', '20分钟', '30分钟', '40分钟', '50分钟', '60分钟', '90分钟', '120分钟'],
    durationIndex: -1,      // 时长选择索引
    currentDuration: 0,     // 当前累计时长
    targetDuration: 120,    // 目标时长

    stepsRange: ['3000步', '5000步', '8000步', '10000步', '12000步', '15000步', '20000步', '30000步', '50000步'],
    stepSelectIndex: -1,    // 步数选择索引
    targetSteps: 8000,      // 目标步数
    currentSteps: 0,        // 当前步数

    planTimeRange: [
      '60分钟 (每天约10分钟 · 新手入门)',
      '90分钟 (约30分钟 × 3天 · 轻松保持)',
      '120分钟 (约40分钟 × 3天 · 规律打卡)',
      '150分钟 (世卫组织推荐 · 黄金健康线)',
      '180分钟 (约45分钟 × 4天 · 进阶塑形)',
      '240分钟 (约60分钟 × 4 days · 强效燃脂)',
      '300分钟 (约60分钟 × 5天 · 运动达人)'
    ],
    planTimeIndex: -1,      // 周目标选择索引
    targetWeekTime: 240,    // 周目标时长
    currentWeekTime: 0      // 当前周累计时长
  },

  /**
   * 记录单次运动时长
   */
  async onDurationChange(e) {
    const index = parseInt(e.detail.value);
    this.setData({ durationIndex: index });

    const selectedStr = this.data.durationRange[index];
    const addMinutes = parseInt(selectedStr);
    const newDuration = this.data.currentDuration + addMinutes;
    const newWeekTime = this.data.currentWeekTime + addMinutes;

    // 更新周进度百分比
    const newPercent = Math.min(Math.round((newWeekTime / this.data.targetWeekTime) * 100), 100) || 0;

    // 锁定渲染流并更新数据
    await this.setData({
      currentDuration: newDuration,
      currentWeekTime: newWeekTime,
      weekProgressPercent: newPercent
    });
    // 存入本地缓存
    wx.setStorageSync('user_current_duration', newDuration);
    wx.showToast({
      title: `已成功添加 ${addMinutes} 分钟运动！`,
      icon: 'success'
    });

    // 同步数据到云端
    await this.uploadCurrentData();
  },

  /**
   * 改变目标步数
   */
  async onplanStepsChange(e) {
    const index = parseInt(e.detail.value);
    this.setData({ stepSelectIndex: index });

    const selectedSteps = parseInt(this.data.stepsRange[index]);
    
    // 锁定步数赋值
    await this.setData({ targetSteps: selectedSteps });
    
    // 刷新计划列表
    await this.updatePlanList(selectedSteps, this.data.targetWeekTime);

    // 存入本地缓存
    wx.setStorageSync('user_target_steps', selectedSteps);

    // 上传云端持久化
    await this.uploadCurrentData();
  },

  /**
   * 改变周目标时间
   */
  async onplanTimeChange(e) {
    const index = parseInt(e.detail.value);
    this.setData({ planTimeIndex: index });

    const selectedTime = parseInt(this.data.planTimeRange[index]);
    const newPercent = Math.min(Math.round((this.data.currentWeekTime / selectedTime) * 100), 100);

    // 锁定时间与圆环渲染
    await this.setData({
      targetWeekTime: selectedTime,
      weekProgressPercent: newPercent
    });

    // 刷新计划列表
    await this.updatePlanList(this.data.targetSteps, selectedTime);

    // 同步至云端
    await this.uploadCurrentData();
  },

  /**
   * 获取微信真实步数
   */
  async getCurrentSteps() {
    const step = (await planService.getSteps()) || 0;
    console.log('今日微信步数拉取成功:', step);
    
    await this.setData({ currentSteps: step });

    // 存入本地缓存
    wx.setStorageSync('user_current_steps', step);
    
    // 上传云端持久化
    await this.uploadCurrentData();
  },

  /**
   * 监听页面加载
   */
  async onLoad(options) {
    // 保持空壳，由 onShow 统一处理加载
    await this.getCurrentSteps();
  },

  /**
   * 更新智能计划列表
   */
  async updatePlanList(steps, weekTime) {
    try {
      const userBmi = (await userService.calculateBMI()) || 22.0;
      console.log('当前智能路由 BMI 身份测算:', userBmi);
      
      // 生成未来7天计划
      const next7DaysPlan = util.generateNext7Days(userBmi, steps, weekTime);

      this.setData({
        weeklyPlanList: next7DaysPlan,
        currentDayIndex: 0
      });
    } catch (err) {
      console.error('❌ 生成计划列表失败:', err);
    }
  },

  /**
   * 上传当前状态至云端
   */
  async uploadCurrentData() {
    try {
      const todayStr = util.getFormattedDate(new Date());

      const uploadPayload = {
        targetSteps: this.data.targetSteps,
        targetWeekTime: this.data.targetWeekTime,
        currentDuration: this.data.currentDuration,
        currentSteps: this.data.currentSteps,
        currentWeekTime: this.data.currentWeekTime,
        weeklyPlanList: this.data.weeklyPlanList,
        updateDate: todayStr
      };

      await planService.saveUserPlan(uploadPayload);
      console.log('⚡ [云端同步成功]');
    } catch (err) {
      console.error('❌ 云端数据同步失败:', err);
    }
  },

  /**
   * 监听页面显示
   */
  async onShow() {
    try {
      const todayStr = util.getFormattedDate(new Date());
      const cloudData = await planService.getUserPlan(todayStr);

      if (cloudData) {
        console.log('🎉 成功捕获云端今日记录...');
        
        // 安全计算百分比，防止除零
        const cloudWeekTime = cloudData.currentWeekTime || 0;
        const cloudTargetWeekTime = cloudData.targetWeekTime || 240;
        const newPercent = Math.min(Math.round((cloudWeekTime / cloudTargetWeekTime) * 100), 100) || 0;

        this.setData({
          targetSteps: cloudData.targetSteps || 8000,
          targetWeekTime: cloudTargetWeekTime,
          currentDuration: cloudData.currentDuration || 0,
          currentSteps: cloudData.currentSteps || 0,
          currentWeekTime: cloudWeekTime,
          weeklyPlanList: cloudData.weeklyPlanList || [],
          weekProgressPercent: newPercent
        });
        wx.setStorageSync('user_current_duration', cloudData.currentDuration || 0);
      } else {
        console.warn('🆕 今日云端暂无记录，启动初始化...');
        // 走安全保底初始化
        await this.updatePlanList(this.data.targetSteps, this.data.targetWeekTime);
      }
    } catch (err) {
      console.error('❌ onShow 执行异常，降级本地渲染:', err);
      await this.updatePlanList(this.data.targetSteps, this.data.targetWeekTime);
    }
  }
});
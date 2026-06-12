// utils/util.js

/**
 * 1. 获取当前或指定日期的 YYYY-MM-DD 格式
 * @param {Date} [date] 可选，传入指定的 Date 对象，不传则默认当前时间
 * @returns {String} 返回标准日期字符串，如 "2026-06-11"
 */
const getFormattedDate = (date = new Date()) => {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * 2. 获取当前或指定时间的 hh:mm 格式
 * @param {Date} [date] 可选，传入指定的 Date 对象，不传则默认当前时间
 * @returns {String} 返回标准时间字符串，如 "21:15"
 */
const getFormattedTime = (date = new Date()) => {
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
};

//获取7天plan计划
const generateNext7Days = (bmi, targetSteps, targetWeekTime) => {
  const plans = [];
  const weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const avgDuration = Math.round(targetWeekTime / 4); 

  // 1. 🦍 模板 A：大基数减脂模板（BMI >= 28）—— 严禁伤膝盖，主打低冲击
  const heavyTemplates = [
    { type: '🚶‍♂️ 关节保护·快走', icon: '👟', sports: ['坡度快走 30分钟', '舒缓拉伸 10分钟'], coachTip: '大基数要好好保护膝盖，快走燃脂效率同样超高！' },
    { type: '🚴‍♂️ 零冲击·动感单车', icon: '🚴‍♂️', sports: ['坐姿骑行 30分钟', '泡沫轴放松'], coachTip: '今天不给双脚压力，单车骑起来，音乐嗨起来！' },
    { type: '☕ 轻量恢复', icon: '🧘‍♀️', sports: ['全身拉伸', '经络拍打放松'], coachTip: '安全第一，感觉关节或心率过高随时停下来休息。' }
  ];

  // 2. 🐆 模板 B：黄金燃脂模板（24 <= BMI < 28）—— 汗流浃背，全速燃脂
  const fatBurnTemplates = [
    { type: '⚡ 进阶HIIT燃脂', icon: '🔥', sports: ['开合跳 120个', '高抬腿 60次', '波比跳 10个'], coachTip: '心率飙升的快乐！脂肪正在疯狂燃烧，撑住！' },
    { type: '🏃‍♂️ 户外耐力跑', icon: '🏃‍♂️', sports: ['规律慢跑 40分钟', '跑后肌肉拉伸'], coachTip: '迈开腿，呼吸保持节奏，今天又是战胜自我的一天。' },
    { type: '☕ 轻量恢复', icon: '🧘‍♀️', sports: ['瑜伽微汗拉伸', '温水泡脚放松'], coachTip: '酸痛是肌肉在成长，今天舒缓拉伸，明天满血复活！' }
  ];

  // 3. 🐅 模板 C：线条塑形模板（BMI < 24）—— 强化核心，雕刻肌肉
  const shapeTemplates = [
    { type: '🏋️‍♂️ 核心肌肉雕刻', icon: '💪', sports: ['平板支撑 4组', '俄罗斯转体 40次', '卷腹'], coachTip: '今天主攻腹部线条，马甲线/腹肌正在向你招手！' },
    { type: '🧘‍♀️ 力量瑜伽塑形', icon: '🧘‍♂️', sports: ['平衡体式练习', '猫牛式脊柱抗衰'], coachTip: '提升身体稳定性和柔韧性，匀称线条练出来。' },
    { type: '☕ 轻量恢复', icon: '😴', sports: ['静态冥想 10分钟', '肌肉泡沫轴滚压'], coachTip: '增肌重在休息和营养，今晚记得多补充优质蛋白质哦。' }
  ];

  // 2. 🧠 核心分流大脑：根据传入的 bmi 自动决定抓哪一个模板库
  let currentSuit = shapeTemplates; // 默认塑形
  if (bmi >= 28) {
    currentSuit = heavyTemplates;   // 肥胖 -> 走保护膝盖大基数
  } else if (bmi >= 24) {
    currentSuit = fatBurnTemplates; // 超重 -> 走热血燃脂
  }

  // 3. 循环组装 7 天日程
  for (let i = 0; i < 7; i++) {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + i);
    
    // 隔天运动算法
    const temp = i % 2 === 0 ? currentSuit[0] : (i === 3 ? currentSuit[2] : currentSuit[1]);
    const isRest = temp.type.includes('恢复');

    plans.push({
      weekDay: i === 0 ? '今天' : weekNames[futureDate.getDay()],
      icon: temp.icon,
      type: temp.type,
      steps: isRest ? Math.round(targetSteps / 2) : targetSteps, 
      duration: isRest ? 0 : avgDuration,   
      sports: temp.sports,                             
      coachTip: temp.coachTip                          
    });
  }
  return plans;
};


// 🌟 核心：用 CommonJS 规范把它们暴露出去
module.exports = {
  getFormattedDate,
  getFormattedTime,
  generateNext7Days
};
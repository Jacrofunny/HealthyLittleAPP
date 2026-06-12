//导入用户数据
const userService = require('../services/userService')
const util = require('../utils/util.js'); 
const healthService={

  //先计算BMR（基础代谢率）  Mifflin-St Jeor公式
  async calcBMR(){
    var BMR= 0 ;
    const userData = await userService.getUserProfile(); //得到用户的数据
    if (!userData) {
      console.warn('[healthService] 未发现用户健康档案，使用默认基准计算');
      return 1500; 
    }

    const age = userData.age;
    const weight = userData.weight-'0';
    const height = userData.height-'0';
    const gender = userData.gender;

    if(gender==='男'){
      //男性公式
      BMR = 10 * weight + 6.25 * height - 5 * age + 5;
    }
    else{
      BMR = 10 * weight + 6.25 * height - 5 * age-161;
    }
    console.log('BMR: ',BMR);
    return BMR;
  },

      /*
    久坐（办公室工作）：BMR × 1.2
    轻度活动（每周1-3次运动）：BMR × 1.375
    中度活动（每周3-5次运动）：BMR × 1.55
    高强度活动（每日运动）：BMR × 1.725
    */
    async calcTDEE(){
      //TDEE = BMR * 1.375 默认为轻度活动
      const BMR = await healthService.calcBMR();
      return BMR * 1.375;
    },

    //根据BMI分档计算每日应该摄入的卡路里
    async calcCalorie(){
      const BMI = await userService.calculateBMI();
      const TDEE = await this.calcTDEE();
      var advIntake = 0;
      var advConsume =0;
      console.log("BMI:",BMI);
      if(BMI<18.5){ //低体重
        //每日摄入：TDEE+ 300~500
        advIntake =TDEE+400;
        advConsume =300;
      }
      else if(BMI>=18.5&&BMI<=24){
        advIntake = TDEE;
        advConsume = 400;
      }
      else{
        //需要减肥
        advIntake = TDEE-400;
        advConsume =550;
      }
      console.log('[calcCalorie]: ',{advIntake,advConsume})
      return {advIntake:Math.round(advIntake),
        advConsume:Math.round(advConsume)};
    },

    //获取云端的今日列表数据

    async getTodayDietList(date)
    {
      try{
        const res = await wx.cloud.database().collection('diet_logs').where({date:date});
        return res.data||[];
      }catch(err)
      {
        console.log('获取每日清单失败',err);
        return [];
      }
    },
    //同步数据到云端
    async syncIntakeToCloud(date,currentList,totalCalorie)
    {
      try{

        const db = wx.cloud.database();
        const statusCollection = db.collection('daily_health_status');
        //取出对应数据
        const statusRes = await statusCollection.where({date:date}).limit(1).get();
        //取出一条statusRes 如果有 就使用它的_id字段来定位该条记录，如果没有 就添加一条记录
        if(statusCollection&&statusCollection.length>0)
        {
          //如果今天的数据已经存在，就更新它的卡路里摄入
          await statusCollection.doc(statusRes.data[0]._id).update({
            data :{calorieIn:totalCalorie}
          });
        }else{
          await statusCollection.add({
            data:{date:date,calorieIn:totalCalorie,calorieOut: 0, hasSteps: 0, hasDuration: 0}
          });
        }
        return true;

      }catch(err){
        console.error(err);
        return false;
      }

    },

    //给主页调用
    getTodayTotalCalorie(){

      try{
        //获取时间
        const formattedDate = util.getFormattedDate();
        const localDietList = wx.getStorageSync(`diet_list_${formattedDate}`);

        let sum = 0;
        //计算和
        localDietList.forEach(item => {
          //计算卡路里综合
          sum += Number(item.calorie);
        });

        return sum;
      }catch(err)
      {
        console.log("获取卡路里err0",err);
        return 0;
      }
    },

    //计算运动消耗卡路里
    /**
     * @param {number} steps-今日步数
     * @param {number} duration-运动时长 （分钟）
     */
    async calculateSportBurnCalories(steps,duration){
        //步数消耗
        const stepCalorie = steps * 0.04;

        //运动消耗
        const exerciseCalorie = duration * 8;

        console.log("[calculateSportBurnCalories]:",{stepCalorie,exerciseCalorie})

        return Math.round(stepCalorie + exerciseCalorie);
    }



}

module.exports = healthService;
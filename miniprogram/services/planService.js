
const planService = {

    data:{
      //定义picker步数范围
      stepsRange:['3000步','5000步','8000步','10000步','12000步','15000步','20000步','30000步','50000步',],
    },


  

  async getSteps(){
    //加载框
    wx.showLoading({ title: '获取中...' });
    
    //尝试获取数据
    try{

      //把获取步数的函数封装为Promise
      const runDateRes = await new Promise((resolve,reject) =>{
        wx.getWeRunData({
          success:(res)=>{
            resolve(res);
          },
          fail:(err)=>{
            reject(err);
          }
        });
      });

      const cloudID =runDateRes.cloudID;

      //将云函数调用封装为PRomise
      const cloudRes = await wx.cloud.callFunction({
        name:'quickstartFunctions',
        data:{
          type:'getWeRunData',
          weRunData:wx.cloud.CloudID(cloudID)
        }
      });

      wx.hideLoading();
      const result = cloudRes.result;

      if(result&&result.success)
      {
        console.log("获取到的步数:", result.step);
        return result.step;
      }
      else{
        console.log("云端解析失败【步数】",result);
        wx.showToast({ title: '解析失败', icon: 'error' });
        return 0;
      }

    }catch(err)
    {
      wx.hideLoading();
      console.error('获取步数失败：', err);

       // 引导用户去设置页开启权限
    wx.showModal({
      title: '温馨提示',
      content: '需要授权微信运动数据才能查看步数哦',
      confirmText: '去设置',
      success(modalRes) {
        if (modalRes.confirm) wx.openSetting();
      }
    });
    return 0;
  
    }
  },


  //持久化

  // 🌟 1. 精准获取今天【最新】的数据
  async getUserPlan(dateStr) {
    const db = wx.cloud.database();
    try {
      const res = await db.collection('user_plans')
        .where({ updateDate: dateStr })
        .orderBy('_id', 'desc') // 核心：按ID倒序排列，确保拿到的永远是最新写入的一条！
        .get();

      return res.data[0] || null;
    } catch (err) {
      console.error("数据库查询失败:", err);
      return null;
    }
  },

  // 🌟 2. 存数据时：有旧的就覆盖（Update），没旧的才新增（Add）
  // 🌟 核心：实现“一天只存一条记录”的黄金逻辑
  async saveUserPlan(planData) {
    const db = wx.cloud.database();
    try {
      // 步骤1：先去数据库里查一下，今天（当前日期）是不是已经创建过记录了？
      // 注意：小程序前端调用数据库，微信会自动帮你加上当前用户的隐藏条件（_openid），绝对不会串号。
      const res = await db.collection('user_plans').where({
        updateDate: planData.updateDate
      }).get();

      // 步骤2：判断今天是否已有记录
      if (res.data && res.data.length > 0) {
        // 🎯 场景 A：今天已经有记录了 ➔ 坚决不新增！拿到这条记录的 ID，用最新数据【覆盖更新】它！
        const docId = res.data[0]._id;
        return await db.collection('user_plans').doc(docId).update({
          data: planData
        });
      } else {
        // 🆕 场景 B：今天是崭新的一天（或者用户刚注册），还没记录 ➔ 才使用【新增】！
        return await db.collection('user_plans').add({
          data: planData
        });
      }
    } catch (err) {
      console.error("❌ 保存至云端失败:", err);
    }
  }


}

module.exports = planService;
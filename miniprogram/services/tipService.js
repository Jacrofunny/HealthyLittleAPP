const db = wx.cloud.database();

const tipService ={

  async fetchRandomTip(){
      try{

        const res = await db.collection('health_tips').get();

        const tips = res.data;

        if(tips.length===0){
          console.log("没有健康提示");
          return "无"
        }
        //返回数据
        const randomIndex = Math.floor(Math.random() * tips.length);
        return tips[randomIndex]
      }catch(err)
      {
        console.error("数据库查询失败", error);
        throw new Error("健康贴士加载失败，请稍后再试");
      }
  }
}

module.exports = tipService;
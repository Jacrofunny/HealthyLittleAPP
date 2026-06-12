//初始化云数据库
const db = wx.cloud.database();
//获取用户集合的引用
const userCollection = db.collection('user_profiles');
//创建服务对象 userService

const userService = {

  //获取对象属性对象的方法
  async getUserProfile(){
    //查询手机缓存
    let localProfile = wx.getStorageSync('user_profile');
    if(localProfile)
    {
      //存在手机缓存
      return localProfile;
    }
      //否则 去云数据库取
      try{
        // 因为有微信自动生成的 _openid 安全隔离，直接 get 就能精准拿到当前登录人的记录
        const res =await userCollection.limit(1).get();

        if(res.data&&res.data.length>0) //记住db.collection().get()云端数据库返回的 是存在data里面的
        {
          const cloudProfile = res.data[0]; //第一条数据
          //先存入缓存
          wx.setStorage('user_profile');
          return cloudProfile;
        }
        else{
          console.log("[userService] 新用户 无档案")
          return null;
        }
      }catch(err)
      {
        console.error('[userService] 从云端获取失败');
        return null;
      }
  },

  //更新对象属性
  async updateUserProfile(fields) {
    try {
      // 1. 查询本地缓存
      let localProfile = wx.getStorageSync('user_profile');

      // 2. 利用解构赋值隔离 _id 和 _openid，防止污染原始数据和引发云数据库报错
      const { _id, _openid, ...updatedFields } = fields;

      // 3. 锁定要操作的文档 ID
      const targetId = (localProfile && localProfile._id) || _id;

      if (targetId) {
        
        console.log('☁️ [userService] 正在更新老用户云端档案...');
        await userCollection.doc(targetId).update({
          data: updatedFields // 此时提交的更新数据不含 _openid
        });

        // 合并旧缓存和最新修改的数据
        const newLocalData = { ...localProfile, ...updatedFields, _id: targetId };
        wx.setStorageSync('user_profile', newLocalData);
        return true;
      } 
      else {
        // 新用户
        console.log('☁️ [userService] 创建新用户档案...');

        const initialProfile = {
          ...updatedFields, // 包含用户刚才选的头像和昵称
          height: fields.height || 175, // 安全兜底：有输入用输入，无输入用默认
          weight: fields.weight || 65,
          age: fields.age || 24,
          gender: fields.gender || '男',
          createTime: db.serverDate()
        };

        const addRes = await userCollection.add({
          data: initialProfile
        });

        // 把云端生成的真实 _id 补回对象并写入本地缓存
        initialProfile._id = addRes._id;
        wx.setStorageSync('user_profile', initialProfile);
        return true;
      }
    } catch (err) {
      console.error('❌ [userService] 同步用户档案失败:', err);
      return false;
    }
  },
  //计算BMI
  async calculateBMI() {
    const userData = await this.getUserProfile();
    const height = userData.height;
    const weight = userData.weight;
    if (!height || !weight) return '0.0';
    const heightInMeters = height / 100;
    return (weight / (heightInMeters * heightInMeters)).toFixed(1);
  }

}

//导出
module.exports = userService;
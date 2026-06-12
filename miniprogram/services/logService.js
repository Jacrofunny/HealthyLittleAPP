const db = wx.cloud.database();
const collection = db.collection('note_logs');

module.exports = {
  // 添加一条新记录
  async addLog(payload) {
    try {
      payload.timestamp = db.serverDate(); // 添加服务端时间戳用于排序
      return await collection.add({ data: payload });
    } catch (err) {
      console.error("写入数据库失败:", err);
      throw err;
    }
  },

  // 获取历史记录列表
  async getLogs() {
    try {
      const res = await collection.orderBy('timestamp', 'desc').limit(20).get();
      return res.data || [];
    } catch (err) {
      console.error("读取数据库失败:", err);
      return [];
    }
  }
};